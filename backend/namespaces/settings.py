import math

from flask import request, session
from flask_restx import Resource, Namespace, fields

from exts import db
from lesson_data import LANGUAGES, LAYOUTS, TOPICS
from models import Setting
from namespaces.auth import login_required


# Create a namespace
settings_ns = Namespace('settings', description='Settings API namespace.')


############### Models ################
# Models for API documentation
setting_model = settings_ns.model('Setting', {
    'id': fields.Integer,
    'user_id': fields.Integer,
    'keyboard_layout': fields.String(default='qwerty'),
    'user_learning_layout': fields.String(default='qwerty'),
    'font_size': fields.String(default='medium'),
    'show_keyboard': fields.Boolean(default=True),
    'show_own_letters': fields.Boolean(default=True),
    'key_hint': fields.String(default='off'),
    'passage_length': fields.String(default='medium'),
    'language': fields.String(default='en'),
    'typing_language': fields.String,
    'goal': fields.String(default=''),
    'accents_required': fields.Boolean(default=True),
    'show_advice': fields.Boolean(default=True),
    'placement': fields.String(default=''),

    # Audio feedback
    'sounds_enabled': fields.Boolean(default=False),
    'key_press_sound': fields.Boolean(default=True),
    'completion_sound': fields.Boolean(default=True),
    'error_sound': fields.Boolean(default=True),

    # Feedback settings
    'enable_error_heatmap': fields.Boolean(default=True),

    # Advanced learning options
    'typing_speed_goal': fields.Integer(default=50),
    'accuracy_goal': fields.Integer(default=90),

})




########################### Functions ################################

def boolean(value):
    if not isinstance(value, bool):
        raise ValueError
    return value

def number(kind, low, high):
    def check(value):
        if isinstance(value, bool):
            raise ValueError
        value = kind(value)  # the browser sends numbers from inputs as strings
        if not math.isfinite(value) or not low <= value <= high:
            raise ValueError
        return value
    return check

def one_of(*choices):
    def check(value):
        value = str(value).lower()
        if value not in choices:
            raise ValueError
        return value
    return check

def placement(value):
    layout, _, topic = str(value).partition(':')
    if value != '-' and not (layout in LAYOUTS and topic in TOPICS):
        raise ValueError
    return value

# The only fields a user may change. Everything else in the request is ignored,
# above all 'id' and 'user_id', which decide whose settings these are.
EDITABLE_SETTINGS = {
    'keyboard_layout': one_of(*LAYOUTS),
    'user_learning_layout': one_of(*LAYOUTS),
    'font_size': one_of('small', 'medium', 'large'),
    'show_keyboard': boolean,
    'show_own_letters': boolean,
    'key_hint': one_of('off', 'mistake', 'always'),
    'passage_length': one_of('short', 'medium', 'long'),
    'language': one_of(*LANGUAGES),
    'typing_language': one_of(*LANGUAGES),
    'goal': one_of('layout', 'language', 'speed'),
    'accents_required': boolean,
    'show_advice': boolean,
    'placement': placement,
    'sounds_enabled': boolean,
    'key_press_sound': boolean,
    'completion_sound': boolean,
    'error_sound': boolean,
    'enable_error_heatmap': boolean,
    'typing_speed_goal': number(int, 1, 400),
    'accuracy_goal': number(int, 0, 100),
}

def validated_settings(data):
    if not isinstance(data, dict):
        settings_ns.abort(400, 'No data provided')
    changes = {}
    for name, check in EDITABLE_SETTINGS.items():
        if data.get(name) is None:
            continue
        try:
            changes[name] = check(data[name])
        except (TypeError, ValueError, OverflowError):
            settings_ns.abort(400, f"Please check the value for {name.replace('_', ' ')}.")
    return changes


############### Routes ################

@settings_ns.route('/all')
class Settings(Resource):
    @login_required
    @settings_ns.marshal_with(setting_model)
    def get(self):
        settings = Setting.query.filter_by(user_id=session['user_id']).first()
        if not settings:
            settings = Setting.get_or_create(session['user_id'])
            db.session.commit()
        return settings, 200

    @login_required
    @settings_ns.expect(setting_model)
    @settings_ns.marshal_with(setting_model)
    def put(self):
        changes = validated_settings(request.get_json(silent=True))
        settings = Setting.get_or_create(session['user_id'])
        for name, value in changes.items():
            setattr(settings, name, value)
        db.session.commit()
        return settings, 200
