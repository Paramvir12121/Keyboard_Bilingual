"""What happens when something goes wrong, comes late or happens twice."""
import random

import extra_texts
import pytest
from botocore.exceptions import EndpointConnectionError
from sqlalchemy import event, inspect, text

import namespaces.auth as auth
from conftest import PASSWORD
from exts import db
from lesson_data import LANGUAGES, LAYOUTS, all_lessons, numbers_of, places_of
from models import PracticeResult, Setting
from setup_database import create_missing
from test_lessons import RESULT, learn, seeded  # noqa: F401
from test_practice import SWITCH, learner  # noqa: F401
from test_security import login, rows


# --- Cognito can't be reached ---

@pytest.mark.parametrize('path, body', [
    ('login', {'username': 'alice', 'password': PASSWORD}),
    ('signup', {'username': 'carol', 'email': 'carol@x.com', 'password': PASSWORD, 'accepted_terms': True}),
    ('signup_confirmation', {'username': 'carol', 'verificationCode': '123456'}),
    ('reset_forgotten_password_confirmation', {'username': 'alice', 'verificationCode': '123456', 'password': PASSWORD}),
])
def test_visitors_are_asked_to_try_again_when_cognito_does_not_answer(browser, monkeypatch, path, body):
    def no_answer(*_, **__):
        raise EndpointConnectionError(endpoint_url='https://cognito')

    class Offline:
        def __getattr__(self, _):
            return no_answer
    monkeypatch.setattr(auth, 'get_cognito_client', Offline)
    answer = browser().post(f'/auth/{path}', json=body)
    assert answer.status_code == 503 and 'try again' in answer.get_json()['message']


def test_the_cognito_client_is_made_once(app):
    with app.app_context():
        assert auth.cognito_client('us-east-1') is auth.cognito_client('us-east-1')


# --- Sessions ---

def test_other_browsers_are_logged_out_when_the_account_is_deleted(browser):
    first, second = browser(), browser()
    login(first), login(second)
    assert second.get('/settings/all').status_code == 200
    assert first.delete('/auth/deleteprofile').status_code == 200
    assert second.get('/settings/all').status_code == 401
    assert second.post('/practice/results', json=SWITCH).status_code == 401


def test_sessions_are_saved_once_a_day(app, alice):
    alice.get('/settings/all')
    assert 'Set-Cookie' not in alice.get('/settings/all').headers
    with alice.session_transaction() as session:
        session['extended'] = '2020-01-01'
    assert 'session=' in alice.get('/settings/all').headers['Set-Cookie']
    assert 'Set-Cookie' not in alice.get('/settings/all').headers


# --- One row of settings for each user ---

def test_settings_made_twice_become_one(app, alice):
    with app.app_context():
        user_id = alice.get('/auth/checklogin').get_json()['user_id']
        Setting.query.delete()
        db.session.commit()
        db.session.execute(text('DROP INDEX uq_settings_user_id'))
        db.session.add_all([Setting(user_id=user_id), Setting(user_id=user_id, placement='qwerty:Numbers'), Setting(user_id=user_id)])
        db.session.commit()
        create_missing()
        create_missing()
        assert [settings.placement for settings in Setting.query.filter_by(user_id=user_id)] == ['qwerty:Numbers']
        assert 'uq_settings_user_id' in {index['name'] for index in inspect(db.engine).get_indexes('settings')}


def test_settings_of_a_faster_request_are_used(app, alice, monkeypatch):
    alice.get('/settings/all')
    with app.app_context():
        saved = Setting.query.one()
        query, calls = Setting.query, []

        class TooEarly:  # finds nothing the first time
            def filter_by(self, **filters):
                calls.append(filters)
                return query.filter_by(user_id=-1) if len(calls) == 1 else query.filter_by(**filters)
        monkeypatch.setattr(Setting, 'query', TooEarly())
        assert Setting.get_or_create(saved.user_id).id == saved.id


def test_settings_are_loaded_once(app, learner):  # noqa: F811
    queries = []
    with app.app_context():
        event.listen(db.engine, 'before_cursor_execute', lambda *args: queries.append(args[2]))
    for path in ('/settings/all', '/practice/words', '/practice/weak-keys', '/lessons/all'):
        queries.clear()
        assert learner.get(path).status_code == 200
        assert sum('FROM settings' in query for query in queries) == 1, path
        assert not [query for query in queries if 'sessions' in query and not query.startswith('SELECT')], path


# --- Lessons ---

def test_every_lesson_has_the_same_place_in_both_languages():
    for layout in (*LAYOUTS, 'all'):
        places = places_of(layout)
        english, french = ({place for (language, _), place in places.items() if language == code} for code in LANGUAGES)
        assert english and english <= french
        assert all(topic == 'Accents' for _, topic, *_ in french - english)
        assert len(places) == len(english) + len(french)
    assert sum(len(places_of(layout)) for layout in (*LAYOUTS, 'all')) == len(all_lessons())


def test_progress_counts_in_both_languages(seeded, alice):  # noqa: F811
    lessons = learn(alice, 'azerty')
    for lesson in (lessons[0], lessons[1], lessons[-1]):
        alice.post(f"/lessons/user_lesson/{lesson['id']}", json=RESULT)
    alice.put('/settings/all', json={'language': 'fr'})
    data = alice.get('/lessons/all').get_json()
    french = data['lessons']
    done = [french[0]['id'], french[1]['id'], french[-1]['id']]
    assert sorted(data['completed_lessons']) == sorted(data['mastered_lessons']) == sorted(done)
    assert data['next_id'] == french[2]['id']
    alice.post(f"/lessons/user_lesson/{done[0]}", json={**RESULT, 'score': 60, 'accuracy': 80})
    for language in LANGUAGES:
        alice.put('/settings/all', json={'language': language})
        data = alice.get('/lessons/all').get_json()
        assert data['best'][str(data['lessons'][0]['id'])] == {'speed': 60, 'accuracy': 95}
    learn(alice, 'dvorak')
    data = alice.get('/lessons/all').get_json()
    # The speed test is the same one on every layout
    assert data['completed_lessons'] == [french[-1]['id']] and data['has_results'] is True


def test_newcomers_have_no_results(seeded, alice):  # noqa: F811
    data = alice.get('/lessons/all').get_json()
    assert (data['best'], data['has_results']) == ({}, False)


def test_numbers_never_take_forever():
    """Two digits left over that make a rude number, such as 69, used to be shuffled forever."""
    for seed in range(2000):
        for digits in extra_texts.DIGITS:
            numbers = numbers_of(list(digits), 32, random.Random(seed))
            assert len(numbers) == 32 and not [n for n in numbers if any(rude in n for rude in extra_texts.RUDE_NUMBERS)]


# --- Practice ---

def test_digits_and_signs_can_be_weak_keys(learner):  # noqa: F811
    learner.post('/practice/results', json={**SWITCH, 'error_keys': {'-': 3, '1': 2, '!': 1, '€': 9}})
    weak = learner.get('/practice/weak-keys').get_json()
    assert [key['key'] for key in weak['keys']] == ['-', '1', '!'] and len(weak['words']) >= 24


def test_a_late_result_does_not_go_back_in_a_story(app, alice):
    result = {**SWITCH, 'kind': 'story', 'chapter': 0, 'passage': 2}
    alice.put('/practice/stories/dracula', json={'chapter': 1, 'passage': 5})  # in another browser, just now
    late = alice.put('/practice/stories/dracula', json={'chapter': 0, 'passage': 3, 'result': result, 'age': 3600})
    assert (late.get_json()['chapter'], late.get_json()['passage']) == (1, 5)
    assert len(rows(app, PracticeResult)) == 1  # but the result counts
    assert alice.put('/practice/stories/emma', json={'chapter': 0, 'passage': 3, 'age': 3600}).get_json()['passage'] == 3
    assert alice.put('/practice/stories/emma', json={'chapter': 0, 'passage': 4, 'age': 3500}).get_json()['passage'] == 4
    assert alice.put('/practice/stories/emma', json={'chapter': 0, 'passage': 4, 'age': 'x'}).status_code == 400
