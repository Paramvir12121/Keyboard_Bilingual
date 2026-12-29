import math
import re
from functools import wraps

from flask import current_app, request, session
from flask_restx import Resource, Namespace, fields
from sqlalchemy.orm import joinedload
from werkzeug.exceptions import HTTPException, NotFound, Unauthorized, Forbidden, BadRequest, InternalServerError

from exts import db
from lesson_data import LAYOUTS, teaching_order
from models import Lesson, UserLesson, Setting
from namespaces.auth import login_required

lessons_ns = Namespace('lessons', description='Lessons API namespace.')

########################## MODELS ############################
user_model = lessons_ns.model('User_stats', {
    'id': fields.Integer(description='The user ID'),
    'username': fields.String(required=True, description='The user username'),
    'email': fields.String(required=True, description='The user email'),
    'password': fields.String(description='The user password'),
    'preferences': fields.Raw(description='User specific preferences in JSON format')
})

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
    'average_time': fields.Float,
    'success_rate': fields.Float,
    # 'content': fields.String
    # The lessons before and after it for the same layout, if any
    'previous_id': fields.Integer,
    'next_id': fields.Integer,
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
def lesson_to_dict(lesson):
    return {
        'id': lesson.id,
        'title': lesson.title,
        'description': lesson.description,
        'topic': lesson.topic,
        'subtopic': lesson.subtopic,
        'keyboard_type': lesson.keyboard_type,
        'keys': lesson.keys,
        'words': lesson.words,
        'difficulty': lesson.difficulty,
        # 'average_time': lesson.average_time,
        # 'success_rate': lesson.success_rate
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
        except Exception as e:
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

def learning_layout(user_id):
    return layout_and_language(user_id)[0]

def layout_and_language(user_id):
    """The layout that someone learns, and the language of the website for them."""
    settings = Setting.query.filter_by(user_id=user_id).first()
    layout = settings.user_learning_layout if settings else 'qwerty'
    return layout if layout in LAYOUTS else 'qwerty', settings.language if settings else 'en'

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


@lessons_ns.route('/dashboard')
class Dashboard(Resource):

    @lessons_ns.marshal_with(user_model)
    @lessons_ns.expect(user_model)
    def get(self):
        pass



# API endpoints
@lessons_ns.route('/all')
class LessonList(Resource):
    @login_required
    # @lessons_ns.marshal_list_with(lesson_model)
    @handle_errors
    def get(self):
        """Get all lessons filtered by the user's keyboard layout and return the list of completed lessons."""
        user_id = session.get('user_id')
        if not user_id:
            return {"message": "Unauthorized"}, 401

        layout, language = layout_and_language(user_id)

        # Get all lessons for the user's learning layout or for 'all'
        lessons = sorted(Lesson.query.filter(
            Lesson.keyboard_type.in_([layout, 'all']), Lesson.language == language
        ).all(), key=teaching_order)

        # The IDs of those that the user has completed, however often
        completed_ids = {lesson_id for (lesson_id,) in db.session.query(UserLesson.lesson_id)
                         .filter_by(user_id=user_id, completed=True).distinct()}
        completed_lessons = sorted(lesson.id for lesson in lessons if lesson.id in completed_ids)
        # Calculate the completion percentage
        total_lessons = len(lessons)
        completed_count = len(completed_lessons)
        complete_percent = (completed_count / total_lessons) * 100 if total_lessons > 0 else 0
        complete_percent = int(round(complete_percent, 2))

        # Without the text to type, which is most of a lesson and only needed on its own page
        lessons_data = [{name: value for name, value in lesson_to_dict(lesson).items() if name != 'words'}
                        for lesson in lessons]
        data = {"lessons": lessons_data, "completed_lessons": completed_lessons, "completion_percentage": complete_percent}
        return data, 200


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
            **lesson_to_dict(lesson),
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


@lessons_ns.route('/error_keys')
class UserLessonErrorKeys(Resource):
    @login_required
    @handle_errors
    def get(self):
        """Get the user's error keys"""
        user_id = session.get('user_id')
        if not user_id:
            return {"message":"Unauthorized"}, 401
        return [error_keys_to_list(result.error_keys) for result in results_of(user_id)], 200
