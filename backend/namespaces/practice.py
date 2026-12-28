"""Everything besides lessons: switch training, weak keys, stories and the words for puzzles.

The stories themselves are files of the website (frontend/public/story-texts). Only the place where
someone stopped is stored here.
"""
from collections import Counter
from datetime import datetime

from flask import request, session
from flask_restx import Namespace, Resource
from sqlalchemy.exc import IntegrityError

from exts import db
from lesson_data import LAYOUTS, WORDS, finger_words
from models import Lesson, PracticeResult, Setting, StoryProgress, UserLesson
from namespaces.auth import login_required
from namespaces.lessons import bounded_number, error_keys_to_list, error_keys_to_text

practice_ns = Namespace('practice', description='Practice besides lessons.')

KINDS = ('switch', 'weak', 'story')
RECENT_RESULTS = 30  # weak keys come from these, so a key you have learned drops out again
WEAK_KEYS = 4


def learning_layout(user_id):
    settings = Setting.query.filter_by(user_id=user_id).first()
    layout = settings.user_learning_layout if settings else 'qwerty'
    return layout if layout in LAYOUTS else 'qwerty'


def known_keys(user_id, layout):
    """The keys of the lessons that were completed, and at least the home row."""
    rows = LAYOUTS[layout]
    known = set(rows[0])
    lessons = (db.session.query(Lesson.keys).join(UserLesson, UserLesson.lesson_id == Lesson.id)
               .filter(UserLesson.user_id == user_id, UserLesson.completed.is_(True),
                       Lesson.keyboard_type == layout).distinct())
    for (keys,) in lessons:
        known |= set(''.join(rows)) if keys == 'all' else set(keys.split())
    return known & set(''.join(rows))


def missed_keys(user_id, layout):
    """How often each key of the layout was missed in the latest results, most often first."""
    lessons = (db.session.query(UserLesson.completed_at, UserLesson.error_keys)
               .join(Lesson, UserLesson.lesson_id == Lesson.id)
               .filter(UserLesson.user_id == user_id, Lesson.keyboard_type == layout)
               .order_by(UserLesson.id.desc()).limit(RECENT_RESULTS))
    others = (db.session.query(PracticeResult.created_at, PracticeResult.error_keys)
              .filter_by(user_id=user_id, layout=layout)
              .order_by(PracticeResult.id.desc()).limit(RECENT_RESULTS))
    latest = sorted([*lessons, *others], key=lambda row: row[0] or datetime.min, reverse=True)
    counts = Counter()
    for _, error_keys in latest[:RECENT_RESULTS]:
        for entry in error_keys_to_list(error_keys):
            key = entry[0].lower()
            if key in ''.join(LAYOUTS[layout]):
                counts[key] += int(entry[2:])
    return counts.most_common()


def json_object():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        practice_ns.abort(400, 'No data provided')
    return data


def new_result(data, kind):
    def optional(name, high):
        return None if data.get(name) is None else round(bounded_number(data, name, high))
    layout = data.get('layout')
    if kind not in KINDS or layout not in tuple(LAYOUTS):  # a tuple: a list from the browser must not crash it
        practice_ns.abort(400, 'This result is not possible.')
    return PracticeResult(
        user_id=session['user_id'], kind=kind, layout=layout,
        score=round(bounded_number(data, 'score', 400)),
        accuracy=round(bounded_number(data, 'accuracy', 100)),
        old_score=optional('old_score', 400), slowdown=optional('slowdown', 10000),
        error_keys=error_keys_to_text(data.get('error_keys')),
    )


@practice_ns.route('/words')
class PracticeWords(Resource):
    @login_required
    def get(self):
        """The keys someone has learned on their new layout, and real words made of them."""
        layout = learning_layout(session['user_id'])
        known = known_keys(session['user_id'], layout)
        return {
            'layout': layout,
            'keys': ''.join(key for row in LAYOUTS[layout] for key in row if key in known),
            'words': [word for word in WORDS if len(word) > 2 and word.isalpha() and set(word) <= known],
            # For the old layout, which needs no lessons
            'all_words': [word for word in WORDS if len(word) > 2 and word.isalpha()],
        }


@practice_ns.route('/weak-keys')
class WeakKeys(Resource):
    @login_required
    def get(self):
        """The keys missed most in recent results, and words to practice them."""
        layout = learning_layout(session['user_id'])
        missed = missed_keys(session['user_id'], layout)[:WEAK_KEYS]
        keys = [key for key, _ in missed]
        known = known_keys(session['user_id'], layout) | set(keys)
        words = finger_words(keys, known, 32)
        # Too few words have Q, or J before its row is learned: fill up with the key next to others
        others = sorted(known - set(keys)) or keys
        for number in range(max(0, 24 - len(words)) if keys else 0):
            key, other = keys[number % len(keys)], others[number * 7 % len(others)]
            words.append((key * 3, key + other + key, other + key + other)[number // len(keys) % 3])
        return {'layout': layout, 'words': words,
                'keys': [{'key': key, 'missed': count} for key, count in missed]}


@practice_ns.route('/results')
class PracticeResults(Resource):
    @login_required
    def get(self):
        """The latest results of one kind on the layout being learned, oldest first."""
        results = (PracticeResult.query
                   .filter_by(user_id=session['user_id'], kind=request.args.get('kind', ''),
                              layout=learning_layout(session['user_id']))
                   .order_by(PracticeResult.id.desc()).limit(20).all())
        return [{'score': result.score, 'accuracy': result.accuracy, 'old_score': result.old_score,
                 'slowdown': result.slowdown} for result in reversed(results)]

    @login_required
    def post(self):
        data = json_object()
        db.session.add(new_result(data, data.get('kind')))
        db.session.commit()
        return {'message': 'Saved.'}, 201


def progress_to_dict(progress):
    return {'story': progress.story, 'chapter': progress.chapter, 'passage': progress.passage,
            'updated_at': progress.updated_at.isoformat() + 'Z'}


@practice_ns.route('/stories')
class Stories(Resource):
    @login_required
    def get(self):
        """Where the user stopped in each story, the latest one first."""
        return [progress_to_dict(progress) for progress in StoryProgress.query
                .filter_by(user_id=session['user_id']).order_by(StoryProgress.updated_at.desc())]


@practice_ns.route('/stories/<string:story>')
class StoryPlace(Resource):
    @login_required
    def put(self, story):
        """Remembers the next passage to type. `result` is about the one just finished, if any."""
        data = json_object()
        place = [data.get('chapter'), data.get('passage')]
        if (len(story) > 50 or not story.replace('-', '').isalnum() or not story.isascii()
                or not all(type(number) is int and 0 <= number < 10000 for number in place)):
            practice_ns.abort(400, 'This place in the story does not exist.')
        result = data.get('result')
        for attempt in range(2):
            progress = StoryProgress.query.filter_by(user_id=session['user_id'], story=story).first()
            if not progress:
                progress = StoryProgress(user_id=session['user_id'], story=story)
                db.session.add(progress)
            progress.chapter, progress.passage = place
            progress.updated_at = datetime.utcnow()
            if isinstance(result, dict):
                db.session.add(new_result(result, 'story'))
            try:
                db.session.commit()
                break
            except IntegrityError:  # another browser started the same story at this moment
                db.session.rollback()
                if attempt:
                    raise
        return progress_to_dict(progress)
