import pytest

from exts import db
from lesson_data import LAYOUTS, RUDE, TOPICS, WORDS, all_lessons, layout_lessons
from models import Lesson, Payment, UserLesson
from setup_database import sync_lessons
from test_security import rows, send_webhook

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
        known |= set(keys)
        assert set(''.join(words)) <= known, lesson['title']
        assert all(key in lesson['words'] for key in keys), lesson['title']
        assert len(words) >= 20, lesson['title']
        drills = [word for word in words if word.rstrip(',.;') not in WORDS]
        assert not [word for word in drills if '/' not in word and any(rude in word for rude in RUDE)]
    assert known == set(''.join(LAYOUTS[layout]))


@pytest.mark.parametrize('layout', LAYOUTS)
def test_every_layout_has_the_whole_alphabet(layout):
    assert set('abcdefghijklmnopqrstuvwxyz') <= set(''.join(LAYOUTS[layout]))
    assert [len(set(row)) for row in LAYOUTS[layout]] == [10, 10, 10]


def test_lessons_fit_the_database_columns():
    titles = [(lesson['keyboard_type'], lesson['title']) for lesson in all_lessons()]
    assert len(titles) == len(set(titles)) == 5 * 33 + 3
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
        assert sync_lessons() == {'added': 5 * 33 + 3 - 1, 'updated': 1, 'merged': 1, 'left as they were': 1}
        assert sync_lessons() == {'added': 0, 'updated': 0, 'merged': 0, 'left as they were': 1}

    updated, = rows(app, Lesson, title=title, keyboard_type='qwerty')
    assert (updated.id, 'safe' in updated.words) == (old.id, False)
    assert [result.lesson_id for result in rows(app, UserLesson)] == [old.id, old.id]
    assert len(rows(app, Lesson, title='t')) == 1


# --- What the app shows ---

@pytest.mark.parametrize('layout', LAYOUTS)
def test_learners_get_the_lessons_of_their_layout_in_order(seeded, alice, layout):
    lessons = [lesson for lesson in learn(alice, layout) if lesson['title'] != 't']
    assert [lesson['keyboard_type'] for lesson in lessons] == [layout] * 33 + ['all'] * 3
    assert list(dict.fromkeys(lesson['topic'] for lesson in lessons)) == [*TOPICS, 'Speed Test']
    assert lessons[0]['title'] == 'Home Row Left Four Keys Lesson 1'
    assert [lesson['difficulty'] for lesson in lessons[-3:]] == ['easy', 'medium', 'hard']


def test_next_lesson_stays_in_the_layout(seeded, alice):
    path, lesson_id = [], learn(alice, 'dvorak')[0]['id']
    while lesson_id:
        lesson = alice.get(f'/lessons/{lesson_id}').get_json()
        assert lesson['previous_id'] == (path[-1]['id'] if path else None)
        path.append(lesson)
        lesson_id = lesson['next_id']
    assert [lesson['keyboard_type'] for lesson in path] == ['dvorak'] * 33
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
