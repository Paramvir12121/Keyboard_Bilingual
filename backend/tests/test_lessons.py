import gzip

import pytest
from sqlalchemy import event, inspect, text

from exts import db
from lesson_data import (ACCENT_KEYS, FINGERS, LANGUAGES, LAYOUTS, MINDFUL, MORE_KEYS, RUDE, TEXTS, TOPICS, all_lessons,
                         fresh_words, keys_in_order, layout_lessons)
from models import Lesson, Payment, UserLesson
from setup_database import create_missing, sync_lessons
from test_security import rows, send_webhook

PER_LAYOUT = 63
EXTRA_TOPICS = ('Letter Groups', 'Capital Letters', 'Punctuation', 'Numbers')  # after the rows, four lessons each
FRENCH_ACCENTS = {'azerty': 7, 'bepo': 4, 'canada': 7, 'canadamulti': 7}  # lessons of the topic Accents
# Both languages have three speed tests
ALL_LESSONS = 2 * (len(LAYOUTS) * PER_LAYOUT + 3) + sum(FRENCH_ACCENTS.values())
RESULT = {'completed': True, 'score': 45, 'completion_time': 5, 'accuracy': 95, 'attempts': 1, 'errors': 0}


@pytest.fixture
def seeded(app):
    with app.app_context():
        sync_lessons()
    return app


def learn(client, layout):
    assert client.put('/settings/all', json={'user_learning_layout': layout}).status_code == 200
    return client.get('/lessons/all').get_json()['lessons']


# --- The lessons themselves ---

@pytest.mark.parametrize('language', LANGUAGES)
@pytest.mark.parametrize('layout', LAYOUTS)
def test_lessons_only_use_keys_that_were_taught(layout, language):
    known = set()
    for lesson in layout_lessons(layout, language):
        if lesson['topic'] in EXTRA_TOPICS:
            continue  # see below
        keys, words = lesson['keys'].split(), lesson['words'].split()
        accents = set()
        if keys == ['all']:
            keys = []
            # Connected French texts have accents and a few signs. Without a key for them, the website takes the letter.
            accents = set("éèêàçùâîôûëï'-") if language == 'fr' else set()
        known |= set(keys)
        assert set(''.join(words)) <= known | accents, lesson['title']
        assert all(key in lesson['words'] for key in keys), lesson['title']
        assert len(words) >= 20, lesson['title']
        if language == 'fr' and lesson['subtopic'] == MINDFUL:
            continue  # whole sentences, with words such as 'passe'
        drills = [word for word in words if word.rstrip(',.;') not in TEXTS[language].words]
        assert not [word for word in drills if '/' not in word and any(rude in word for rude in RUDE)]
    taught = set(keys_in_order(layout))
    assert known == (taught if language == 'fr' else taught - set(ACCENT_KEYS.get(layout, '')))


@pytest.mark.parametrize('language', LANGUAGES)
@pytest.mark.parametrize('layout', LAYOUTS)
def test_capitals_punctuation_and_numbers_come_after_the_rows(layout, language):
    lessons = [lesson for lesson in layout_lessons(layout, language) if lesson['topic'] in EXTRA_TOPICS]
    assert [lesson['topic'] for lesson in lessons] == [topic for topic in EXTRA_TOPICS for _ in range(4)]
    letters = set('abcdefghijklmnopqrstuvwxyz')
    accents = set("éèêàçùâîôûëï") if language == 'fr' else set()  # only in sentences, or on layouts that have them
    known = letters | accents
    for lesson in lessons:
        words, keys = lesson['words'].split(), lesson['keys'].split()
        if lesson['topic'] == 'Capital Letters':
            known |= {letter.upper() for letter in letters} | set('.,')
        if lesson['title'].startswith(('Numbers: Sentences', 'Chiffres\u00a0: phrases')):
            known |= set(':')
        known |= set(keys) if keys != ['all'] else set()
        assert set(''.join(words)) <= known, lesson['title']
        assert keys == ['all'] or all(key in lesson['words'] for key in keys), lesson['title']
        assert len(words) >= 20, lesson['title']
        if lesson['topic'] in ('Letter Groups', 'Numbers'):
            assert not [word for word in words if any(rude in word for rude in ('69', '88', '666', '1488'))]
    # Each hand's capitals are those that the other Shift key is for
    left, right = lessons[4:6]
    for lesson, start in ((left, 0), (right, 5)):
        hand = {key for row in LAYOUTS[layout] for key in row[start:start + 5]} | set(''.join(MORE_KEYS.get(layout, ())) if start else '')
        assert {word[0].lower() for word in lesson['words'].split()} <= hand
    names = {word[0] for word in ' '.join((left['words'], right['words'])).split()}
    assert {letter.upper() for letter in letters} <= names


def test_a_lesson_has_other_words_each_time_that_follow_the_same_rules(seeded, alice):
    lessons = {lesson['title']: lesson['id'] for lesson in learn(alice, 'colemak')}
    def words(title):
        return alice.get(f'/lessons/{lessons[title]}').get_json()['words'].split()
    for title in ('Words: L U Y ;', 'Whole Top Row: Review', 'Capitals: Names and Places', 'Numbers: Mixed'):
        first, second = words(title), words(title)
        assert first != second and len(second) >= 30
    assert set(''.join(words('Words: A R S T'))) == set('arst')
    for title in ('Mindful Home Row 1', 'Periods and Commas', 'Common Words: Beginner', 'First Steps: A R S T'):
        assert words(title) == words(title)


def test_new_keys_are_those_that_no_lesson_had_before(seeded, alice):
    new = {}
    for lesson in learn(alice, 'colemak'):
        if lesson['keyboard_type'] == 'colemak':
            new[lesson['title']] = ''.join(alice.get(f"/lessons/{lesson['id']}").get_json()['new_keys'])
    assert {title: keys for title, keys in new.items() if keys} == {
        'First Steps: A R S T': 'arst', 'First Steps: N E I O': 'neio', 'Whole Home Row: D H': 'dh',
        'First Steps: Q W F P': 'qwfp', 'First Steps: L U Y ;': 'luy;', 'Whole Top Row: G J': 'gj',
        'First Steps: Z X C V': 'zxcv', 'First Steps: M , . /': 'm,./', 'Whole Bottom Row: B K': 'bk',
        'Capitals: Left Hand': 'ARST', 'Capitals: Right Hand': 'HNEI', 'Question and Exclamation Marks': '?!',
        'Apostrophes and Hyphens': "'-", 'Quotation Marks, Colons and Parentheses': '":()',
        'Numbers: 1 to 5': '12345', 'Numbers: 6 to 0': '67890',
    }


# --- Mastery and the placement test ---

def test_a_lesson_is_mastered_with_the_accuracy_that_the_user_aims_for(seeded, alice):
    first, second, *_ = learn(alice, 'colemak')
    alice.post(f"/lessons/user_lesson/{first['id']}", json={**RESULT, 'accuracy': 89})
    alice.post(f"/lessons/user_lesson/{second['id']}", json={**RESULT, 'accuracy': 90})
    alice.post(f"/lessons/user_lesson/{second['id']}", json={**RESULT, 'accuracy': 20})  # it stays mastered
    data = alice.get('/lessons/all').get_json()
    assert (data['completed_lessons'], data['mastered_lessons']) == ([first['id'], second['id']], [second['id']])
    alice.put('/settings/all', json={'accuracy_goal': 80})
    assert alice.get('/lessons/all').get_json()['mastered_lessons'] == [first['id'], second['id']]


@pytest.mark.parametrize('language', LANGUAGES)
@pytest.mark.parametrize('layout', LAYOUTS)
def test_the_placement_test_goes_through_the_topics(seeded, alice, layout, language):
    alice.put('/settings/all', json={'language': language, 'user_learning_layout': layout})
    placement = alice.get('/lessons/placement').get_json()
    assert placement['layout'] == layout
    accents = ['Accents'] if language == 'fr' and layout in FRENCH_ACCENTS else []
    assert [stage['topic'] for stage in placement['stages']] == [
        'Home Row', 'Top Row', 'Bottom Row', *accents, 'Capital Letters', 'Numbers']
    assert all(len(stage['words']) > 100 for stage in placement['stages'])
    assert [stage['next'] for stage in placement['stages']] == [
        'Top Row', 'Bottom Row', *(accents or ['Letter Groups']), *(['Letter Groups'] if accents else []), 'Punctuation', 'Speed Test']


def test_lessons_start_where_the_placement_test_says(seeded, alice):
    lessons = learn(alice, 'colemak')
    def upcoming():
        next_id = alice.get('/lessons/all').get_json()['next_id']
        return next(lesson for lesson in lessons if lesson['id'] == next_id)
    assert alice.get('/settings/all').get_json()['placement'] == ''
    assert upcoming() == lessons[0]
    assert alice.put('/settings/all', json={'placement': 'colemak:Top Row'}).status_code == 200
    assert upcoming()['title'] == 'First Steps: Q W F P'
    words = alice.get('/practice/words').get_json()
    assert set(words['keys']) == set(LAYOUTS['colemak'][0])
    alice.put('/settings/all', json={'placement': 'colemak:Bottom Row'})
    assert set(alice.get('/practice/words').get_json()['keys']) == set(''.join(LAYOUTS['colemak'][:2]))
    alice.put('/settings/all', json={'placement': 'colemak:Numbers'})
    assert set(alice.get('/practice/words').get_json()['keys']) == set(keys_in_order('colemak'))
    for wrong in ('colemak', 'colemak:Nothing', 'xx:Top Row', ':'):
        assert alice.put('/settings/all', json={'placement': wrong}).status_code == 400
    # The earlier ones come after the last one
    alice.put('/settings/all', json={'placement': 'colemak:Speed Test'})
    for lesson in lessons[-3:]:
        assert upcoming() == lesson
        alice.post(f"/lessons/user_lesson/{lesson['id']}", json=RESULT)
    assert upcoming() == lessons[0]
    # It says nothing about another layout
    learn(alice, 'dvorak')
    alice.put('/settings/all', json={'placement': 'colemak:Numbers'})
    assert alice.get('/lessons/all').get_json()['next_id'] == learn(alice, 'dvorak')[0]['id']


def test_french_lessons_teach_the_accents_of_a_layout():
    for layout in LAYOUTS:
        lessons = [lesson for lesson in layout_lessons(layout, 'fr') if lesson['topic'] == 'Accents']
        assert len(lessons) == FRENCH_ACCENTS.get(layout, 0)
        assert set(''.join(lesson['keys'].replace(' ', '') for lesson in lessons)) >= set(ACCENT_KEYS.get(layout, ''))
        assert not [lesson for lesson in layout_lessons(layout, 'en') if lesson['topic'] == 'Accents']


@pytest.mark.parametrize('language', LANGUAGES)
@pytest.mark.parametrize('layout', LAYOUTS)
def test_every_layout_has_mindful_lessons(layout, language):
    mindful = [lesson for lesson in layout_lessons(layout, language) if lesson['subtopic'] == MINDFUL]
    assert [lesson['topic'] for lesson in mindful] == [
        'Home Row', 'Home Row', 'Top Row', 'Top Row', 'Bottom Row', 'Bottom Row'] + ['Mindful Practice'] * 8
    assert [lesson['title'] for lesson in mindful[6:]] == list(TEXTS[language].mindful_order)
    assert len({lesson['words'] for lesson in mindful}) == len(mindful) == 14

    # The finger lessons go through the real columns of the layout, one finger after the other
    for hand, fingers in FINGERS.items():
        lesson, = (lesson for lesson in mindful if lesson['title'] == TEXTS[language].finger_title(hand))
        words = lesson['words'].split()
        for place, columns in enumerate(fingers):
            keys = {row[column] for row in LAYOUTS[layout] for column in columns} - set('^' if language == 'fr' else '^éèà')
            part = words[place * 10:place * 10 + 10]
            assert len(part) == 10 and keys <= set(''.join(part)), (lesson['title'], keys, part)
            assert all(set(word) & keys for word in part)


@pytest.mark.parametrize('layout', LAYOUTS)
def test_every_layout_has_the_whole_alphabet(layout):
    assert set('abcdefghijklmnopqrstuvwxyz') <= set(''.join((*LAYOUTS[layout], *MORE_KEYS.get(layout, ()))))
    assert [len(set(row)) for row in LAYOUTS[layout]] == [10, 10, 10]


def test_lessons_fit_the_database_columns():
    titles = [(lesson['language'], lesson['keyboard_type'], lesson['title']) for lesson in all_lessons()]
    assert len(titles) == len(set(titles)) == ALL_LESSONS
    for lesson in all_lessons():
        for name, limit in {'title': 100, 'topic': 100, 'subtopic': 100, 'keyboard_type': 50, 'keys': 50, 'difficulty': 20}.items():
            assert len(lesson[name]) <= limit


# --- Putting them in the database ---

def test_updating_lessons_keeps_results_and_other_lessons(app, alice):
    former, title = 'Home Row Left Four Keys Lesson 1', 'First Steps: A S D F'
    with app.app_context():
        for _ in range(2):  # two of the old scripts added the same lesson
            db.session.add(Lesson(title=former, topic='Home Row', subtopic='Left Side',
                                  keyboard_type='qwerty', keys='a s d f', words='safe,fast,daisy'))
        db.session.commit()
    old, copy = sorted(rows(app, Lesson, title=former), key=lambda lesson: lesson.id)
    for lesson in (old, copy):
        assert alice.post(f'/lessons/user_lesson/{lesson.id}', json=RESULT).status_code == 201

    with app.app_context():
        assert sync_lessons() == {'added': ALL_LESSONS - 1, 'updated': 1, 'merged': 1, 'left as they were': 1}
        assert sync_lessons() == {'added': 0, 'updated': 0, 'merged': 0, 'left as they were': 1}

    updated, = rows(app, Lesson, title=title, keyboard_type='qwerty', language='en')
    assert not rows(app, Lesson, title=former)
    assert (updated.id, 'safe' in updated.words) == (old.id, False)
    assert [result.lesson_id for result in rows(app, UserLesson)] == [old.id, old.id]
    assert len(rows(app, Lesson, title='t')) == 1


# --- What the app shows ---

@pytest.mark.parametrize('layout', LAYOUTS)
def test_learners_get_the_lessons_of_their_layout_in_order(seeded, alice, layout):
    lessons = [lesson for lesson in learn(alice, layout) if lesson['title'] != 't']
    assert [lesson['keyboard_type'] for lesson in lessons] == [layout] * PER_LAYOUT + ['all'] * 3
    assert list(dict.fromkeys(lesson['topic'] for lesson in lessons)) == [topic for topic in TOPICS if topic != 'Accents']
    assert lessons[0]['title'] == f"First Steps: {' '.join(LAYOUTS[layout][0][:4]).upper()}"
    assert [lesson['difficulty'] for lesson in lessons[-3:]] == ['easy', 'medium', 'hard']
    # The same order as in lesson_data.py, although the database doesn't know it
    assert [lesson['title'] for lesson in lessons[:-3]] == [lesson['title'] for lesson in layout_lessons(layout)]


def test_the_language_decides_which_lessons_there_are(seeded, alice):
    english = learn(alice, 'canada')
    assert alice.put('/settings/all', json={'language': 'fr'}).get_json()['language'] == 'fr'
    french = alice.get('/lessons/all').get_json()['lessons']
    assert [lesson['title'] for lesson in french[:-3]] == [lesson['title'] for lesson in layout_lessons('canada', 'fr')]
    assert not {lesson['id'] for lesson in english} & {lesson['id'] for lesson in french}
    lesson = alice.get(f"/lessons/{french[0]['id']}").get_json()
    assert (lesson['previous_id'], lesson['next_id']) == (None, french[1]['id'])
    assert alice.put('/settings/all', json={'language': 'xx'}).status_code == 400


def test_next_lesson_stays_in_the_layout(seeded, alice):
    path, lesson_id = [], learn(alice, 'dvorak')[0]['id']
    while lesson_id:
        lesson = alice.get(f'/lessons/{lesson_id}').get_json()
        assert lesson['previous_id'] == (path[-1]['id'] if path else None)
        path.append(lesson)
        lesson_id = lesson['next_id']
    assert [lesson['keyboard_type'] for lesson in path] == ['dvorak'] * PER_LAYOUT
    assert alice.get('/lessons/99999').status_code == 404


def test_results_come_back_in_order_with_whole_error_keys(app, alice):
    for score, error_keys in ((10, {}), (20, {'a': 12, ',': 3, ':': 1, ' ': 2}), (30, None)):
        assert alice.post('/lessons/user_lesson/1', json={**RESULT, 'score': score, 'error_keys': error_keys}).status_code == 201
    with app.app_context():  # rows from before the columns were always filled in
        db.session.add(UserLesson(user_id=1, lesson_id=1))
        db.session.commit()
    results = alice.get('/lessons/typingspeed').get_json()
    assert [result['score'] for result in results] == [10, 20, 30, None]
    assert [sorted(result['error_keys']) for result in results] == [[], [' :2', ',:3', '::1', 'a:12'], [], []]
    assert alice.get('/lessons/error_keys').get_json() == [result['error_keys'] for result in results]


# --- Payments ---

def test_a_payment_is_recorded_once_and_does_not_block_deleting_the_account(app, alice, browser):
    paid = {'metadata': {'user_id': '1'}, 'payment_status': 'paid', 'amount_total': 1399, 'currency': 'usd'}
    for _ in range(2):  # Stripe repeats events
        assert send_webhook(browser(), paid).status_code == 200
    assert [(payment.user_id, payment.amount, payment.currency) for payment in rows(app, Payment)] == [(1, 13.99, 'usd')]
    assert alice.delete('/auth/deleteprofile').status_code == 200
    assert not rows(app, Payment)


# --- Speed ---

def test_the_list_of_lessons_leaves_out_the_text_to_type(seeded, alice):
    lesson = learn(alice, 'colemak')[0]
    assert 'words' not in lesson
    assert alice.get(f"/lessons/{lesson['id']}").get_json()['words']


def test_many_results_need_no_more_queries(seeded, alice):
    with seeded.app_context():
        lesson_ids = [lesson.id for lesson in Lesson.query.filter_by(language='en')
                      .filter(Lesson.keyboard_type.in_(['qwerty', 'all']))]
        db.session.add_all(UserLesson(user_id=1, lesson_id=lesson_ids[i % len(lesson_ids)], completed=True, score=40)
                           for i in range(400))
        db.session.commit()
        engine = db.engine
    queries = []
    event.listen(engine, 'before_cursor_execute', lambda *args: queries.append(args[2]))
    learned = alice.get('/lessons/all').get_json()
    assert len(alice.get('/lessons/typingspeed').get_json()) == 400
    assert len(learned['completed_lessons']) == len(learned['lessons'])
    assert learned['completion_percentage'] == 100
    assert len(queries) <= 10, queries


def test_setup_adds_missing_indexes_to_tables_that_exist(app):
    with app.app_context():
        db.session.execute(text('DROP INDEX ix_user_lessons_user_id'))
        db.session.commit()
        for _ in range(2):  # safe to run again
            create_missing()
        assert 'ix_user_lessons_user_id' in {index['name'] for index in inspect(db.engine).get_indexes('user_lessons')}


def test_long_answers_are_compressed_for_browsers_that_ask(seeded, alice):
    plain = alice.get('/lessons/all')
    small = alice.get('/lessons/all', headers={'Accept-Encoding': 'gzip, br'})
    assert 'Content-Encoding' not in plain.headers
    assert small.headers['Content-Encoding'] == 'gzip'
    assert 'Accept-Encoding' in small.headers['Vary']
    assert gzip.decompress(small.data) == plain.data
    assert int(small.headers['Content-Length']) == len(small.data) < len(plain.data) / 5
    assert 'Content-Encoding' not in alice.get('/settings/all', headers={'Accept-Encoding': 'gzip'}).headers


def test_setup_adds_missing_columns_and_keeps_what_was_saved(app, alice):
    alice.put('/settings/all', json={'typing_speed_goal': 77})
    new = ('show_own_letters', 'key_hint', 'sounds_enabled', 'passage_length', 'language', 'accents_required', 'show_advice', 'placement')
    with app.app_context():
        for name in new:
            db.session.execute(db.text(f'ALTER TABLE settings DROP COLUMN {name}'))
        db.session.commit()
        create_missing()
        create_missing()  # a second time changes nothing
    saved = alice.get('/settings/all').get_json()
    assert [saved[name] for name in new] == [True, 'off', False, 'medium', 'en', True, True, '']
    assert saved['typing_speed_goal'] == 77
