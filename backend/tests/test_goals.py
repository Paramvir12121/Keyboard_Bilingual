"""The goal from the setup, and a language to type in that isn't that of the website."""
import pytest

from exts import db
from lesson_data import LANGUAGES, LAYOUTS, layout_lessons, names_of, same_letters, speed_tests
from models import Setting
from setup_database import create_missing
from test_practice import learner  # noqa: F401

START = {'kind': 'start', 'layout': 'qwerty', 'score': 41, 'accuracy': 87, 'error_keys': {'b': 3, 'p': 2}}


def put(client, **settings):
    answer = client.put('/settings/all', json=settings)
    assert answer.status_code == 200
    return answer.get_json()


def test_goal_and_typing_language_are_checked(alice):
    saved = alice.get('/settings/all').get_json()
    assert (saved['goal'], saved['typing_language']) == ('', None)
    saved = put(alice, goal='language', typing_language='fr')
    assert (saved['goal'], saved['typing_language'], saved['language']) == ('language', 'fr', 'en')
    for wrong in ({'goal': 'money'}, {'goal': ['speed']}, {'typing_language': 'xx'}):
        assert alice.put('/settings/all', json=wrong).status_code == 400


def test_existing_accounts_get_the_new_columns(app, alice):
    put(alice, language='fr', typing_speed_goal=77)
    with app.app_context():
        for table, column in (('settings', 'goal'), ('settings', 'typing_language'), ('practice_results', 'language')):
            db.session.execute(db.text(f'ALTER TABLE {table} DROP COLUMN {column}'))
        db.session.commit()
        create_missing()
        assert Setting.query.one().typing_speed_goal == 77
    saved = alice.get('/settings/all').get_json()
    assert (saved['goal'], saved['typing_language'], saved['language']) == ('', None, 'fr')


def test_lessons_follow_the_website_until_a_language_is_chosen(learner):  # noqa: F811
    put(learner, language='fr')
    assert {lesson['language'] for lesson in learner.get('/lessons/all').get_json()['lessons']} == {'fr'}
    put(learner, language='en', typing_language='fr')
    assert {lesson['language'] for lesson in learner.get('/lessons/all').get_json()['lessons']} == {'fr'}


def test_french_lessons_on_an_english_website(learner):  # noqa: F811
    put(learner, user_learning_layout='canada', language='en', typing_language='fr')
    lessons = learner.get('/lessons/all').get_json()['lessons']
    titles = [lesson['title'] for lesson in lessons]
    assert titles[0] == 'First Steps: A S D F' and 'The Acute Accent' in titles and titles[-1] == 'Common Words: Advanced'
    accents = next(lesson for lesson in lessons if lesson['title'] == 'The Acute Accent')
    opened = learner.get(f"/lessons/{accents['id']}").get_json()
    assert (opened['title'], opened['language']) == ('The Acute Accent', 'fr')
    assert 'é' in opened['words'] and opened['description'] == accents['description']
    learner.post(f"/lessons/user_lesson/{accents['id']}", json={
        'completed': True, 'score': 30, 'completion_time': 60, 'accuracy': 95, 'attempts': 1, 'errors': 1, 'error_keys': {}})
    result, = learner.get('/practice/history').get_json()
    assert (result['name'], result['language'], result['layout']) == ('The Acute Accent', 'fr', 'canada')
    put(learner, language='fr')
    assert learner.get('/practice/history').get_json()[0]['name'] == "L'accent aigu"


@pytest.mark.parametrize('layout', [*LAYOUTS, 'all'])
def test_every_lesson_has_a_name_in_both_languages(layout):
    for language, other in (LANGUAGES, LANGUAGES[::-1]):
        lessons = speed_tests(language) if layout == 'all' else layout_lessons(layout, language)
        names = names_of(layout, language, other)
        assert list(names) == [lesson['title'] for lesson in lessons]
        assert len({title for title, _ in names.values()}) == len(lessons)
        twins = speed_tests(other) if layout == 'all' else layout_lessons(layout, other)
        known = {lesson['title'] for lesson in twins}
        different = [title for lesson, (title, _) in zip(lessons, names.values())
                     if title not in known and lesson['topic'] not in ('Accents', 'Letter Groups')]
        assert not different


def test_who_knows_the_letters():
    assert same_letters('canada', 'qwerty') and same_letters('qwerty', 'canadamulti') and same_letters('dvorak', 'dvorak')
    assert not same_letters('azerty', 'qwerty') and not same_letters('qwerty', None)


def test_the_test_in_another_language_starts_with_words(learner):  # noqa: F811
    def stages(**settings):
        put(learner, **settings)
        found = learner.get('/lessons/placement').get_json()['stages']
        return [(stage['topic'], stage['next']) for stage in found], found[0]['words'].split()

    topics, words = stages(goal='language', typing_language='fr', user_learning_layout='canada', keyboard_layout='qwerty')
    assert topics == [('Home Row', 'Accents'), ('Accents', 'Letter Groups'), ('Capital Letters', 'Punctuation'), ('Numbers', 'Speed Test')]
    assert len(words) == 30 and all(word.isascii() and word.isalpha() for word in words)
    assert stages(user_learning_layout='qwerty')[0][0] == ('Home Row', 'Letter Groups')
    assert [topic for topic, _ in stages(user_learning_layout='azerty')[0]][:3] == ['Home Row', 'Top Row', 'Bottom Row']
    assert [topic for topic, _ in stages(goal='layout', user_learning_layout='canada')[0]][:3] == ['Home Row', 'Top Row', 'Bottom Row']


def test_the_starting_point_counts(learner):  # noqa: F811
    put(learner, user_learning_layout='qwerty', keyboard_layout='qwerty', goal='speed', typing_language='fr')
    assert learner.post('/practice/results', json=START).status_code == 201
    result, = learner.get('/practice/history').get_json()
    assert (result['kind'], result['name'], result['speed'], result['language']) == ('start', 'Starting Point', 41, 'fr')
    weak = learner.get('/practice/weak-keys').get_json()
    assert [key['key'] for key in weak['keys']] == ['b', 'p']
