import math
import random
import re
from functools import wraps

from flask import current_app, request, session
from flask_restx import Resource, Namespace, fields
from sqlalchemy.orm import joinedload
from werkzeug.exceptions import HTTPException, NotFound, Unauthorized, Forbidden, BadRequest, InternalServerError

from exts import db
from lesson_data import LAYOUTS, ROWS, TOPICS, fresh_words, layout_lessons, names_in, new_keys, places_of, same_letters, teaching_order, words_of
from models import Lesson, UserLesson, Setting
from namespaces.auth import login_required

lessons_ns = Namespace('lessons', description='Lessons API namespace.')

########################## MODELS ############################
# Models for API documentation
lesson_model = lessons_ns.model('Lesson', {
    'id': fields.Integer,
    'title': fields.String,
    'description': fields.String,
    'topic': fields.String,
    'subtopic': fields.String,
    'keyboard_type': fields.String,
    'keys': fields.String,
    'words': fields.String,
    'difficulty': fields.String,
    'language': fields.String,  # of the words; the title and description are in that of the website
    'average_time': fields.Float,
    'success_rate': fields.Float,
    # The lessons before and after it for the same layout, if any
    'previous_id': fields.Integer,
    'next_id': fields.Integer,
    'new_keys': fields.List(fields.String),  # those that no lesson before it had
    'earlier_speeds': fields.List(fields.Integer),  # the user's latest results in it, oldest first
})

lesson_completion_model = lessons_ns.model('LessonCompletion', {
    'completed': fields.Boolean(required=True),
    'score': fields.Integer(required=True),
    'completion_time': fields.Float(required=True),
    'accuracy': fields.Float(required=True),
    'attempts': fields.Integer(required=True),
    'errors': fields.Integer(required=True),
    'error_keys': fields.Raw(required=True)  # Assuming error_keys is a dictionary
})
def lesson_to_dict(lesson, language):
    """`language` is that of the website, which the lesson is described in."""
    title, description = names_in(language, lesson)
    return {
        'id': lesson.id,
        'title': title,
        'description': description or lesson.description,
        'topic': lesson.topic,
        'subtopic': lesson.subtopic,
        'keyboard_type': lesson.keyboard_type,
        'keys': lesson.keys,
        'words': lesson.words,
        'difficulty': lesson.difficulty,
        'language': lesson.language,
    }

########################### Functions ################################

def handle_errors(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        try:
            return f(*args, **kwargs)
        except Unauthorized as e:
            print(f"Unauthorized error: {str(e)}")
            return {"message": "Unauthorized access."}, 401
        except Forbidden as e:
            print(f"Forbidden error: {str(e)}")
            return {"message": "Forbidden access."}, 403
        except NotFound as e:
            print(f"Not found error: {str(e)}")
            return {"message": "Resource not found."}, 404
        except BadRequest as e:
            print(f"Bad request error: {str(e)}")
            return {"message": str(e)}, 400
        except InternalServerError as e:
            print(f"Internal server error: {str(e)}")
            return {"message": "Internal server error."}, 500
        except HTTPException as e:
            print(f"HTTP exception: {str(e)}")
            return {"message": e.description}, e.code
        except Exception:
            # The details go to the log, not to the visitor
            current_app.logger.exception('Unexpected error in %s', request.path)
            return {"message": "Something went wrong on our side. Please try again."}, 500
    return decorated_function


EARLIER_SPEEDS = 4  # shown next to a new result

# What the website calls these numbers
RESULT_NAMES = {'score': 'speed', 'completion_time': 'time', 'errors': 'number of mistakes'}


def bounded_number(data, name, high):
    """A finite number from 0 to high. The browser sends some of these as strings."""
    try:
        value = float(data.get(name) or 0)
    except (TypeError, ValueError):
        value = math.nan
    if not 0 <= value <= high:  # also false for NaN
        lessons_ns.abort(400, f'The {RESULT_NAMES.get(name, name)} of this result is not possible.')
    return value

def error_keys_to_text(error_keys):
    """{'a': 2, 'b': 1} -> 'a:2,b:1', cut to whole entries that fit the 200 character column."""
    if not isinstance(error_keys or {}, dict):
        lessons_ns.abort(400, 'error_keys must be an object.')
    text = ''
    for key, count in (error_keys or {}).items():
        entry = f"{',' if text else ''}{key}:{count}"
        if len(text) + len(entry) > 200:
            break
        text += entry
    return text

def error_keys_to_list(text):
    """'a:2,,:1' -> ['a:2', ',:1']. A plain split(',') would tear the comma key apart."""
    return re.findall(r'(?:^|(?<=,))[^\n]:\d+(?=,|$)', text or '')

def settings_of(user_id):
    return Setting.query.filter_by(user_id=user_id).first()

def learning_layout(user_id):
    return layout_and_language(settings_of(user_id))[0]

def layout_and_language(settings):
    """The layout that someone learns, and the language they type in."""
    layout = settings.user_learning_layout if settings else 'qwerty'
    return layout if layout in LAYOUTS else 'qwerty', (settings.typing_language or settings.language) if settings else 'en'

def website_language(settings):
    return settings.language if settings else 'en'

def placed_topic(settings, layout):
    """The topic that the placement test chose for this layout, or None."""
    placed_layout, _, topic = (settings.placement if settings else '').partition(':')
    return topic if placed_layout == layout and topic in TOPICS else None

def next_lesson(lessons, completed, topic):
    """The first lesson that isn't completed, from `topic` on. The ones before it come last."""
    start = next((place for place, lesson in enumerate(lessons)
                  if topic and lesson.topic in TOPICS and TOPICS.index(lesson.topic) >= TOPICS.index(topic)), 0)
    return next((lesson for lesson in lessons[start:] + lessons[:start] if lesson.id not in completed), None)

def place_of(lesson):
    """What a lesson has in common with the same one in other languages. Lessons from before those of lesson_data.py
    are only the same as themselves."""
    return places_of(lesson.keyboard_type).get((lesson.language, lesson.title), lesson.id)

def best_results(user_id, lessons):
    """The best speed and accuracy for the ID of each of the `lessons` that was completed, in whatever language."""
    results = (db.session.query(Lesson.id, Lesson.keyboard_type, Lesson.language, Lesson.title,
                                db.func.max(UserLesson.score), db.func.max(UserLesson.accuracy))
               .join(UserLesson, UserLesson.lesson_id == Lesson.id)
               .filter(UserLesson.user_id == user_id, UserLesson.completed.is_(True),
                       Lesson.keyboard_type.in_({lesson.keyboard_type for lesson in lessons}))
               .group_by(Lesson.id))
    best = {}
    for row in results:
        speed, accuracy = best.get(place_of(row), (0, 0))
        best[place_of(row)] = max(speed, row[-2] or 0), max(accuracy, row[-1] or 0)
    return {lesson.id: best[place] for lesson in lessons if (place := place_of(lesson)) in best}

def earlier_speeds(user_id, lesson):
    """Speed tests are the same for every layout, so only those on the current one can be compared."""
    results = db.session.query(UserLesson.score).filter_by(user_id=user_id, lesson_id=lesson.id)
    if lesson.keyboard_type == 'all':
        results = results.filter_by(user_learning_layout=learning_layout(user_id))
    latest = results.filter(UserLesson.score.isnot(None)).order_by(UserLesson.id.desc()).limit(EARLIER_SPEEDS)
    return [score for (score,) in latest][::-1]

def results_of(user_id):
    """The user's results, oldest first, which the graphs and 'last 5' averages rely on."""
    return (UserLesson.query.options(joinedload(UserLesson.lesson).load_only(Lesson.title))
            .filter_by(user_id=user_id).order_by(UserLesson.id).all())


######################### APIs ###############################


# API endpoints
@lessons_ns.route('/all')
class LessonList(Resource):
    @login_required
    @handle_errors
    def get(self):
        """Get all lessons filtered by the user's keyboard layout and return the list of completed lessons."""
        user_id = session.get('user_id')
        if not user_id:
            return {"message": "Unauthorized"}, 401

        settings = settings_of(user_id)
        layout, language = layout_and_language(settings)

        # All lessons for the user's learning layout or for 'all'
        lessons = sorted(Lesson.query.filter(
            Lesson.keyboard_type.in_([layout, 'all']), Lesson.language == language
        ).all(), key=teaching_order)

        best = best_results(user_id, lessons)
        completed_ids = set(best)
        goal = settings.accuracy_goal if settings and settings.accuracy_goal is not None else 90
        upcoming = next_lesson(lessons, completed_ids, placed_topic(settings, layout))
        completed_lessons = sorted(lesson.id for lesson in lessons if lesson.id in completed_ids)
        # Calculate the completion percentage
        total_lessons = len(lessons)
        completed_count = len(completed_lessons)
        complete_percent = (completed_count / total_lessons) * 100 if total_lessons > 0 else 0
        complete_percent = int(round(complete_percent, 2))

        # Without the text to type, which is most of a lesson and only needed on its own page
        lessons_data = [{name: value for name, value in lesson_to_dict(lesson, website_language(settings)).items() if name != 'words'}
                        for lesson in lessons]
        data = {"lessons": lessons_data, "completed_lessons": completed_lessons, "completion_percentage": complete_percent,
                # Completed with the accuracy that the user aims for
                "mastered_lessons": [id for id in completed_lessons if best[id][1] >= goal],
                "best": {id: {"speed": speed, "accuracy": round(accuracy)} for id, (speed, accuracy) in best.items()},
                # Also in lessons for other layouts
                "has_results": bool(best) or db.session.query(UserLesson.id).filter_by(user_id=user_id).first() is not None,
                "accuracy_goal": goal, "next_id": upcoming.id if upcoming else None}
        return data, 200


@lessons_ns.route('/placement')
class Placement(Resource):
    @login_required
    @handle_errors
    def get(self):
        """A piece of text for each topic, in the order of the lessons. The website stops where it gets too hard."""
        settings = settings_of(session['user_id'])
        layout, language = layout_and_language(settings)
        by_topic = {}
        for lesson in layout_lessons(layout, language, seed=random.randrange(1, 10 ** 9)):
            # The last lesson of each that has loose words from all of the topic
            if (lesson['topic'] in ROWS and lesson['subtopic'] == 'Complete') or lesson['subtopic'] == lesson['topic']:
                by_topic[lesson['topic']] = lesson['words']
        stages = [topic for topic in (*ROWS, 'Accents', 'Capital Letters', 'Numbers') if topic in by_topic]
        def after(topic):
            """Where someone starts who can type this topic. Punctuation isn't tested, so it comes up in any case."""
            following = [other for other in TOPICS[TOPICS.index(topic) + 1:] if other != 'Accents' or other in by_topic]
            return 'Speed Test' if topic == stages[-1] else following[0]
        following = {topic: after(topic) for topic in stages}
        if settings and settings.goal == 'language' and same_letters(layout, settings.keyboard_layout):
            # They know the letters already, so one piece with any words takes the place of the rows
            words = [word for word in words_of(language) if len(word) > 2 and word.isascii() and word.isalpha()]
            by_topic['Home Row'] = ' '.join(random.sample(words, 30))
            following['Home Row'] = following['Bottom Row']
            stages = [topic for topic in stages if topic not in ROWS[1:]]
        return {'layout': layout, 'stages': [{'topic': topic, 'words': by_topic[topic], 'next': following[topic]}
                                             for topic in stages]}, 200


@lessons_ns.route('/<int:id>')
class LessonDetail(Resource):
    @login_required
    @handle_errors
    @lessons_ns.marshal_with(lesson_model)
    def get(self, id):
        """Get a lesson by its ID"""
        lesson = Lesson.query.get_or_404(id)
        same_layout = sorted(Lesson.query.filter_by(keyboard_type=lesson.keyboard_type, language=lesson.language).all(),
                             key=teaching_order)
        position = same_layout.index(lesson)
        return {
            **lesson_to_dict(lesson, website_language(settings_of(session['user_id']))),
            'words': fresh_words(lesson) or lesson.words,
            'new_keys': new_keys(lesson, same_layout[:position]),
            'previous_id': same_layout[position - 1].id if position > 0 else None,
            'next_id': same_layout[position + 1].id if position + 1 < len(same_layout) else None,
            'earlier_speeds': earlier_speeds(session['user_id'], lesson),
        }

@lessons_ns.route('/user_lesson/<int:lesson_id>')
class UserLessonCreate(Resource):
    @lessons_ns.expect(lesson_completion_model)
    @login_required
    def post(self, lesson_id):
        """Create a new user lesson"""
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return {"message": "No data provided"}, 400
        lesson = db.session.get(Lesson, lesson_id)
        if not lesson:
            return {"message": "Lesson not found."}, 404

        # Results are measured in the browser, so they can be faked. These limits only
        # keep out impossible values.
        user_lesson = UserLesson(
            user_id=session['user_id'],
            lesson_id=lesson_id,
            completed=data.get('completed') is True,
            score=round(bounded_number(data, 'score', 400)),
            completion_time=bounded_number(data, 'completion_time', 24 * 3600),
            accuracy=bounded_number(data, 'accuracy', 100),
            attempts=round(bounded_number(data, 'attempts', 1000)),
            errors=round(bounded_number(data, 'errors', 100000)),
            error_keys=error_keys_to_text(data.get('error_keys')),
            user_learning_layout=(learning_layout(session['user_id']) if lesson.keyboard_type == 'all'
                                  else lesson.keyboard_type),
        )
        db.session.add(user_lesson)
        db.session.commit()
        return {'message': 'User lesson created successfully'}, 201
    

@lessons_ns.route('/typingspeed')
class UserLessonTypingSpeed(Resource):
    @login_required
    @handle_errors
    def get(self):
        """Get the user's typing speed"""
        user_id = session.get('user_id')
        if not user_id:
            return {"message": "Unauthorized"}, 401
        
        return [{
            "score": result.score,
            "accuracy": None if result.accuracy is None else round(result.accuracy),
            "error_keys": error_keys_to_list(result.error_keys),
            "lesson": result.lesson.title,
            "lesson_id": result.lesson_id,
            "completion_time": result.completion_time,
        } for result in results_of(user_id)], 200
