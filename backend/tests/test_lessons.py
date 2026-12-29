import gzip

import pytest
from sqlalchemy import event, inspect, text

from exts import db
from lesson_data import FINGERS, LAYOUTS, MINDFUL, MINDFUL_ORDER, RUDE, TOPICS, WORDS, all_lessons, layout_lessons
from models import Lesson, Payment, UserLesson
from setup_database import create_missing, sync_lessons
from test_security import rows, send_webhook

PER_LAYOUT = 47
ALL_LESSONS = len(LAYOUTS) * PER_LAYOUT + 3  # and three speed tests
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

@pytest.mark.parametrize('layout', LAYOUTS)
def test_lessons_only_use_keys_that_were_taught(layout):
    known = set()
    for lesson in layout_lessons(layout):
        keys, words = lesson['keys'].split(), lesson['words'].split()
        if keys == ['all']:
            keys = []
        known |= set(keys)
        assert set(''.join(words)) <= known, lesson['title']
        assert all(key in lesson['words'] for key in keys), lesson['title']
        assert len(words) >= 20, lesson['title']
        drills = [word for word in words if word.rstrip(',.;') not in WORDS]
        assert not [word for word in drills if '/' not in word and any(rude in word for rude in RUDE)]
    assert known == set(''.join(LAYOUTS[layout]))


@pytest.mark.parametrize('layout', LAYOUTS)
def test_every_layout_has_mindful_lessons(layout):
    mindful = [lesson for lesson in layout_lessons(layout) if lesson['subtopic'] == MINDFUL]
    assert [lesson['topic'] for lesson in mindful] == [
        'Home Row', 'Home Row', 'Top Row', 'Top Row', 'Bottom Row', 'Bottom Row'] + ['Mindful Practice'] * 8
    assert [lesson['title'] for lesson in mindful[6:]] == list(MINDFUL_ORDER)
    assert len({lesson['words'] for lesson in mindful}) == len(mindful) == 14

    # The finger lessons go through the real columns of the layout, one finger after the other
    for hand, fingers in FINGERS.items():
        lesson, = (lesson for lesson in mindful if lesson['title'] == f'Finger by Finger, {hand} Hand')
        words = lesson['words'].split()
        for place, columns in enumerate(fingers):
            keys = {row[column] for row in LAYOUTS[layout] for column in columns}
            part = words[place * 10:place * 10 + 10]
            assert len(part) == 10 and keys <= set(''.join(part)), (lesson['title'], keys, part)
            assert all(set(word) & keys for word in part)


@pytest.mark.parametrize('layout', LAYOUTS)
def test_every_layout_has_the_whole_alphabet(layout):
    assert set('abcdefghijklmnopqrstuvwxyz') <= set(''.join(LAYOUTS[layout]))
    assert [len(set(row)) for row in LAYOUTS[layout]] == [10, 10, 10]


def test_lessons_fit_the_database_columns():
    titles = [(lesson['keyboard_type'], lesson['title']) for lesson in all_lessons()]
    assert len(titles) == len(set(titles)) == ALL_LESSONS
    for lesson in all_lessons():
        for name, limit in {'title': 100, 'topic': 100, 'subtopic': 100, 'keyboard_type': 50, 'keys': 50, 'difficulty': 20}.items():
            assert len(lesson[name]) <= limit


# --- Putting them in the database ---

def test_updating_lessons_keeps_results_and_other_lessons(app, alice):
    title = 'Home Row Left Four Keys Lesson 1'
    with app.app_context():
        for _ in range(2):  # two of the old scripts added the same lesson
            db.session.add(Lesson(title=title, topic='Home Row', subtopic='Left Side',
                                  keyboard_type='qwerty', keys='a s d f', words='safe,fast,daisy'))
        db.session.commit()
    old, copy = sorted(rows(app, Lesson, title=title), key=lambda lesson: lesson.id)
    for lesson in (old, copy):
        assert alice.post(f'/lessons/user_lesson/{lesson.id}', json=RESULT).status_code == 201

    with app.app_context():
        assert sync_lessons() == {'added': ALL_LESSONS - 1, 'updated': 1, 'merged': 1, 'left as they were': 1}
        assert sync_lessons() == {'added': 0, 'updated': 0, 'merged': 0, 'left as they were': 1}

    updated, = rows(app, Lesson, title=title, keyboard_type='qwerty')
    assert (updated.id, 'safe' in updated.words) == (old.id, False)
    assert [result.lesson_id for result in rows(app, UserLesson)] == [old.id, old.id]
    assert len(rows(app, Lesson, title='t')) == 1


# --- What the app shows ---

@pytest.mark.parametrize('layout', LAYOUTS)
def test_learners_get_the_lessons_of_their_layout_in_order(seeded, alice, layout):
    lessons = [lesson for lesson in learn(alice, layout) if lesson['title'] != 't']
    assert [lesson['keyboard_type'] for lesson in lessons] == [layout] * PER_LAYOUT + ['all'] * 3
    assert list(dict.fromkeys(lesson['topic'] for lesson in lessons)) == [*TOPICS, 'Speed Test']
    assert lessons[0]['title'] == 'Home Row Left Four Keys Lesson 1'
    assert [lesson['difficulty'] for lesson in lessons[-3:]] == ['easy', 'medium', 'hard']
    # The same order as in lesson_data.py, although the database doesn't know it
    assert [lesson['title'] for lesson in lessons[:-3]] == [lesson['title'] for lesson in layout_lessons(layout)]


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
        lesson_ids = [lesson.id for lesson in Lesson.query]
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
    new = ('show_own_letters', 'key_hint', 'sounds_enabled', 'passage_length')
    with app.app_context():
        for name in new:
            db.session.execute(db.text(f'ALTER TABLE settings DROP COLUMN {name}'))
        db.session.commit()
        create_missing()
        create_missing()  # a second time changes nothing
    saved = alice.get('/settings/all').get_json()
    assert [saved[name] for name in new] == [True, 'off', False, 'medium']
    assert saved['typing_speed_goal'] == 77
