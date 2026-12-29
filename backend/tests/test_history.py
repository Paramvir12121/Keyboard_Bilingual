from datetime import datetime

from exts import db
from models import UserLesson
from test_practice import LESSON, SWITCH, finish, learner  # noqa: F401


def lesson_id(client, title):
    return next(lesson['id'] for lesson in client.get('/lessons/all').get_json()['lessons'] if lesson['title'] == title)


def speed_test(client):
    return next(lesson['id'] for lesson in client.get('/lessons/all').get_json()['lessons']
                if lesson['topic'] == 'Speed Test')


def learn(client, layout):
    client.put('/settings/all', json={'user_learning_layout': layout})


def test_history_has_everything_with_its_layout(learner):  # noqa: F811
    assert learner.get('/practice/history').get_json() == []
    finish(learner, 'Home Row Left Four Keys Lesson 1', r=2)
    learner.post('/practice/results', json=SWITCH)
    place = {'chapter': 0, 'passage': 1, 'result': {'layout': 'colemak', 'score': 25, 'accuracy': 97, 'error_keys': {},
                                                    'chapter': 0, 'passage': 0}}
    assert learner.put('/practice/stories/dracula', json=place).status_code == 200
    learner.post(f'/lessons/user_lesson/{speed_test(learner)}', json=LESSON)
    learn(learner, 'qwerty')
    learner.post(f'/lessons/user_lesson/{speed_test(learner)}', json={**LESSON, 'score': 60})

    history = learner.get('/practice/history').get_json()
    assert [(result['kind'], result['layout'], result['speed'], result['old_speed']) for result in history] == [
        ('lesson', 'colemak', 30, None), ('switch', 'colemak', 21, 60), ('story', 'colemak', 25, None),
        ('lesson', 'colemak', 30, None), ('lesson', 'qwerty', 60, None)]
    assert history[0]['name'] == 'Home Row Left Four Keys Lesson 1' and history[0]['error_keys'] == ['r:2']
    assert [history[2][name] for name in ('story', 'chapter', 'passage')] == ['dracula', 0, 0]
    assert history[1]['story'] is None
    assert [result['date'] for result in history] == sorted(result['date'] for result in history)
    assert history[0]['date'].endswith('Z')


def test_history_is_private(learner, app):  # noqa: F811
    finish(learner, 'Home Row Left Four Keys Lesson 1')
    other = app.test_client()
    assert other.get('/practice/history').status_code == 401


def test_old_speed_tests_count_for_the_layout_of_the_lesson_before(learner, app):  # noqa: F811
    test = speed_test(learner)
    learner.post(f'/lessons/user_lesson/{test}', json=LESSON)
    finish(learner, 'Home Row Left Four Keys Lesson 1')
    learner.post(f'/lessons/user_lesson/{test}', json=LESSON)
    with app.app_context():
        UserLesson.query.update({'user_learning_layout': None})
        db.session.commit()
    learn(learner, 'dvorak')
    assert {result['layout'] for result in learner.get('/practice/history').get_json()} == {'colemak'}


def test_history_survives_incomplete_old_results(learner, app):  # noqa: F811
    finish(learner, 'Home Row Left Four Keys Lesson 1')
    finish(learner, 'Home Row Left Four Keys Lesson 1')
    with app.app_context():
        first, second = UserLesson.query.order_by(UserLesson.id)
        first.score = None
        second.accuracy = second.error_keys = None
        second.completed_at = datetime(2024, 1, 2)
        db.session.commit()
    [result] = learner.get('/practice/history').get_json()
    assert (result['accuracy'], result['error_keys'], result['date']) == (None, [], '2024-01-02T00:00:00Z')


def test_a_lesson_knows_the_latest_speeds(learner):  # noqa: F811
    lesson = lesson_id(learner, 'Home Row Left Four Keys Lesson 1')
    assert learner.get(f'/lessons/{lesson}').get_json()['earlier_speeds'] == []
    for score in range(20, 26):
        learner.post(f'/lessons/user_lesson/{lesson}', json={**LESSON, 'score': score})
    assert learner.get(f'/lessons/{lesson}').get_json()['earlier_speeds'] == [22, 23, 24, 25]


def test_speed_tests_are_compared_on_the_same_layout_only(learner):  # noqa: F811
    test = speed_test(learner)
    learner.post(f'/lessons/user_lesson/{test}', json={**LESSON, 'score': 20})
    learn(learner, 'qwerty')
    learner.post(f'/lessons/user_lesson/{test}', json={**LESSON, 'score': 70})
    assert learner.get(f'/lessons/{test}').get_json()['earlier_speeds'] == [70]
    learn(learner, 'colemak')
    assert learner.get(f'/lessons/{test}').get_json()['earlier_speeds'] == [20]
