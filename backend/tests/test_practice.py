import pytest

from conftest import PASSWORD
from exts import db
from lesson_data import LAYOUTS, keys_in_order
from models import PracticeResult, StoryProgress
from setup_database import create_missing, sync_lessons
from test_security import rows

LESSON = {'completed': True, 'score': 30, 'completion_time': 60, 'accuracy': 90, 'attempts': 1, 'errors': 3}
SWITCH = {'kind': 'switch', 'layout': 'colemak', 'score': 21, 'accuracy': 95, 'old_score': 60, 'slowdown': 35,
          'error_keys': {'r': 2}}


@pytest.fixture
def learner(app, alice):
    with app.app_context():
        sync_lessons()
    assert alice.put('/settings/all', json={'user_learning_layout': 'colemak'}).status_code == 200
    return alice


def finish(client, title, **error_keys):
    lesson = next(lesson for lesson in client.get('/lessons/all').get_json()['lessons'] if lesson['title'] == title)
    assert client.post(f"/lessons/user_lesson/{lesson['id']}", json={**LESSON, 'error_keys': error_keys}).status_code == 201


def test_words_only_use_keys_from_completed_lessons(learner):
    first = learner.get('/practice/words').get_json()
    assert (first['layout'], first['keys']) == ('colemak', LAYOUTS['colemak'][0])
    assert len(first['words']) >= 30 and set(''.join(first['words'])) <= set(first['keys'])
    finish(learner, 'First Steps: Q W F P')
    second = learner.get('/practice/words').get_json()
    assert second['keys'] == LAYOUTS['colemak'][0] + 'qwfp'
    assert len(second['words']) > len(first['words'])
    finish(learner, 'Follow Your Breath')
    assert learner.get('/practice/words').get_json()['keys'] == ''.join(LAYOUTS['colemak'])


@pytest.mark.parametrize('layout', LAYOUTS)
def test_every_beginner_has_enough_words(learner, layout):
    learner.put('/settings/all', json={'user_learning_layout': layout, 'language': 'en'})
    assert len(learner.get('/practice/words').get_json()['words']) >= 30
    learner.put('/settings/all', json={'language': 'fr'})
    french = learner.get('/practice/words').get_json()
    assert len(french['words']) >= 12 and 'histoire' in french['all_words']
    assert set(''.join(french['words'])) <= set(french['keys'])
    assert french['needs_top_row'] == (layout == 'azerty')


def test_weak_accents_come_with_words_that_have_them(learner):
    learner.put('/settings/all', json={'user_learning_layout': 'azerty', 'language': 'fr'})
    learner.post('/practice/results', json={**SWITCH, 'layout': 'azerty', 'error_keys': {'é': 4}})
    weak = learner.get('/practice/weak-keys').get_json()
    assert weak['keys'] == [{'key': 'é', 'missed': 4}] and all('é' in word for word in weak['words'])


def test_chosen_keys_can_be_practiced(learner):
    def weak(keys):
        return learner.get('/practice/weak-keys', query_string={'keys': keys}).get_json()
    result = weak('Er')
    assert [key['key'] for key in result['keys']] == ['e', 'r'] and all(set(word) & set('er') for word in result['words'])
    assert set(''.join(weak('57')['words'])) <= set('0123456789') and len(weak('5')['words']) >= 24
    assert all('?' in word for word in weak('?')['words'][:10])
    assert len(weak('abcdefgh')['keys']) == 4
    assert weak('€ ')['keys'] == []  # nothing to practice, so what was missed: nothing yet


def test_weak_keys_come_from_recent_results_and_drop_out_again(learner):
    assert learner.get('/practice/weak-keys').get_json() == {'layout': 'colemak', 'words': [], 'keys': []}
    finish(learner, 'First Steps: A R S T', a=1, r=5, **{' ': 9})
    learner.post('/practice/results', json={**SWITCH, 'error_keys': {'R': 1, 't': 3, '"': 8}})
    weak = learner.get('/practice/weak-keys').get_json()
    assert weak['keys'] == [{'key': 'r', 'missed': 6}, {'key': 't', 'missed': 3}, {'key': 'a', 'missed': 1}]
    assert len(weak['words']) >= 24 and all(set(word) & set('rta') for word in weak['words'])
    assert set(''.join(weak['words'])) <= set(LAYOUTS['colemak'][0])
    for _ in range(30):
        learner.post('/practice/results', json={**SWITCH, 'kind': 'weak', 'error_keys': {}})
    assert learner.get('/practice/weak-keys').get_json()['keys'] == []


@pytest.mark.parametrize('layout', LAYOUTS)
def test_every_key_can_be_practiced(learner, layout):
    learner.put('/settings/all', json={'user_learning_layout': layout})
    for key in keys_in_order(layout):
        learner.post('/practice/results', json={**SWITCH, 'layout': layout, 'error_keys': {key: 1}})
        words = learner.get('/practice/weak-keys').get_json()['words']
        assert len(words) >= 8
        with learner.application.app_context():
            PracticeResult.query.delete()
            db.session.commit()


def test_results_belong_to_one_user_and_layout(learner, browser):
    assert learner.post('/practice/results', json=SWITCH).status_code == 201
    assert learner.get('/practice/results?kind=switch').get_json() == [
        {'score': 21, 'accuracy': 95, 'old_score': 60, 'slowdown': 35}]
    assert learner.get('/practice/results?kind=weak').get_json() == []
    bob = browser()
    assert bob.get('/practice/results?kind=switch').status_code == 401
    bob.post('/auth/login', json={'username': 'bob', 'password': PASSWORD})
    assert bob.get('/practice/results?kind=switch').get_json() == []


@pytest.mark.parametrize('change', [
    {'kind': 'other'}, {'kind': None}, {'layout': 'maltron'}, {'layout': ['qwerty']}, {'score': 999}, {'score': 'x'},
    {'accuracy': 101}, {'slowdown': -1}, {'error_keys': 'x'}])
def test_impossible_results_are_refused(app, learner, change):
    assert learner.post('/practice/results', json={**SWITCH, **change}).status_code == 400
    assert not rows(app, PracticeResult)


def test_a_story_goes_on_in_another_browser(app, learner, browser):
    place = {'chapter': 0, 'passage': 5, 'result': {'layout': 'colemak', 'score': 30, 'accuracy': 97, 'error_keys': {'e': 1}}}
    assert learner.get('/practice/stories').get_json() == []
    assert learner.put('/practice/stories/dracula', json=place).status_code == 200
    learner.put('/practice/stories/the-war-of-the-worlds', json={'chapter': 2, 'passage': 0})
    assert learner.put('/practice/stories/dracula', json={**place, 'passage': 6}).get_json()['passage'] == 6

    other = browser()
    assert other.get('/practice/stories').status_code == 401
    other.post('/auth/login', json={'username': 'alice', 'password': PASSWORD})
    assert [(story['story'], story['chapter'], story['passage']) for story in other.get('/practice/stories').get_json()] == [
        ('dracula', 0, 6), ('the-war-of-the-worlds', 2, 0)]
    assert len(rows(app, StoryProgress)) == 2 and len(rows(app, PracticeResult)) == 2


@pytest.mark.parametrize('story,place', [
    ('dracula', {}), ('dracula', {'chapter': -1, 'passage': 0}), ('dracula', {'chapter': True, 'passage': 0}),
    ('dracula', {'chapter': 0, 'passage': 10000}), ('dracula', {'chapter': 0, 'passage': '1'}),
    ('a.b', {'chapter': 0, 'passage': 0}), ('x' * 51, {'chapter': 0, 'passage': 0})])
def test_impossible_places_are_refused(app, learner, story, place):
    assert learner.put(f'/practice/stories/{story}', json=place).status_code == 400
    assert not rows(app, StoryProgress)


def test_the_best_score_of_each_passage(app, learner):
    def result(passage, score, **more):
        return {'layout': 'colemak', 'score': score, 'accuracy': 90, 'chapter': 1, 'passage': passage, **more}
    url = '/practice/stories/dracula'
    learner.put(url, json={'chapter': 1, 'passage': 1, 'result': result(0, 30)})
    learner.put(url, json={'chapter': 1, 'passage': 2, 'result': result(1, 25)})
    learner.put(url, json={'chapter': 1, 'passage': 3, 'result': {'layout': 'colemak', 'score': 99, 'accuracy': 9}})
    for again in (result(0, 34, accuracy=97, error_keys={'e': 2}), result(0, 20), result(1, 80, layout='dvorak'), result(0, 90, story='emma')):
        assert learner.post('/practice/results', json={'kind': 'story', 'story': 'dracula', **again}).status_code == 201
    assert learner.get(f'{url}?chapter=1').get_json() == [
        {'passage': 0, 'score': 34, 'accuracy': 97, 'error_keys': ['e:2']},
        {'passage': 1, 'score': 25, 'accuracy': 90, 'error_keys': []}]
    assert learner.get(f'{url}?chapter=0').get_json() == []
    assert learner.get('/practice/stories').get_json()[0]['passage'] == 3  # typing one again doesn't move the place


@pytest.mark.parametrize('place', [
    {'chapter': 0}, {'chapter': -1, 'passage': 0}, {'chapter': 0, 'passage': '1'}, {'story': ['x'], 'chapter': 0, 'passage': 0},
    {'story': None, 'chapter': 0, 'passage': 0}])
def test_scores_for_impossible_passages_are_refused(app, learner, place):
    result = {'kind': 'story', 'story': 'dracula', 'layout': 'colemak', 'score': 30, 'accuracy': 90, **place}
    assert learner.post('/practice/results', json=result).status_code == 400
    assert not rows(app, PracticeResult)
    assert learner.get('/practice/stories/dracula').status_code == 400


def test_deleting_the_account_deletes_practice_too(app, learner):
    learner.post('/practice/results', json=SWITCH)
    learner.put('/practice/stories/dracula', json={'chapter': 0, 'passage': 1})
    assert learner.delete('/auth/deleteprofile').status_code == 200
    assert not rows(app, StoryProgress) and not rows(app, PracticeResult)


def test_setup_adds_the_tables_to_a_database_without_them(app):
    with app.app_context():
        for model in (StoryProgress, PracticeResult):
            model.__table__.drop(db.engine)
        create_missing()
        assert StoryProgress.query.count() == PracticeResult.query.count() == 0
