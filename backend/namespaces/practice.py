"""Everything besides lessons: switch training, weak keys, stories and the words for puzzles.

The stories themselves are files of the website (frontend/public/story-texts). Only the place where
someone stopped is stored here.
"""
from collections import Counter
from datetime import datetime, timedelta

from flask import request, session
from flask_restx import Namespace, Resource
from sqlalchemy.exc import IntegrityError

from exts import db
from lesson_data import LAYOUTS, MORE_KEYS, ROWS, TOPICS, finger_words, keys_in_order, names_in, words_of
from models import Lesson, PracticeResult, StoryProgress, UserLesson
from namespaces.auth import login_required
from namespaces.lessons import (bounded_number, error_keys_to_list, error_keys_to_text, layout_and_language, learning_layout,
                                placed_topic, settings_of, website_language)

practice_ns = Namespace('practice', description='Practice besides lessons.')

KINDS = {'switch': 'Switch Training', 'weak': 'Weak Keys', 'story': 'Story', 'start': 'Starting Point'}
RECENT_RESULTS = 30  # weak keys come from these, so a key you have learned drops out again
WEAK_KEYS = 4
DIGITS = '0123456789'
SIGNS = "?!:-'.,"  # those that can be practiced after a word
FEWEST_WORDS = 12  # AZERTY's home row has no vowels, so nobody can practice words with it alone


def known_keys(user_id, settings, layout):
    """The keys of the lessons that were completed or that the placement test skipped, and at least the home row."""
    keys_of_layout = set(keys_in_order(layout))
    known = set(LAYOUTS[layout][0] + MORE_KEYS.get(layout, ('',))[0])
    topic = placed_topic(settings, layout)
    if topic and topic not in (*ROWS, 'Accents'):
        return keys_of_layout
    for row, keys, more in zip(ROWS, LAYOUTS[layout], MORE_KEYS.get(layout, ('', '', ''))):
        if topic and TOPICS.index(row) < TOPICS.index(topic):
            known |= set(keys + more)
    lessons = (db.session.query(Lesson.keys).join(UserLesson, UserLesson.lesson_id == Lesson.id)
               .filter(UserLesson.user_id == user_id, UserLesson.completed.is_(True),
                       Lesson.keyboard_type == layout).distinct())
    for (keys,) in lessons:
        known |= keys_of_layout if keys == 'all' else set(keys.split())
    return known & keys_of_layout


def practicable_keys(layout):
    return {*keys_in_order(layout), *DIGITS, *SIGNS}


def missed_keys(user_id, layout):
    """How often each key was missed in the latest results, most often first. Only those that can be practiced."""
    lessons = (db.session.query(UserLesson.completed_at, UserLesson.error_keys)
               .join(Lesson, UserLesson.lesson_id == Lesson.id)
               .filter(UserLesson.user_id == user_id, Lesson.keyboard_type == layout)
               .order_by(UserLesson.id.desc()).limit(RECENT_RESULTS))
    others = (db.session.query(PracticeResult.created_at, PracticeResult.error_keys)
              .filter_by(user_id=user_id, layout=layout)
              .order_by(PracticeResult.id.desc()).limit(RECENT_RESULTS))
    latest = sorted([*lessons, *others], key=lambda row: row[0] or datetime.min, reverse=True)
    counts = Counter()
    possible = practicable_keys(layout)
    for _, error_keys in latest[:RECENT_RESULTS]:
        for entry in error_keys_to_list(error_keys):
            key = entry[0].lower()
            if key in possible:
                counts[key] += int(entry[2:])
    return counts.most_common()


def lesson_history(user_id):
    """Everything typed in lessons and speed tests, oldest first."""
    rows = (db.session.query(UserLesson, Lesson.title, Lesson.keyboard_type, Lesson.language)
            .join(Lesson, UserLesson.lesson_id == Lesson.id)
            .filter(UserLesson.user_id == user_id, UserLesson.score.isnot(None), UserLesson.completed_at.isnot(None))
            .order_by(UserLesson.id).all())
    # Speed tests are the same for every layout, and older results don't say which one it was: most
    # likely that of the lesson before
    settings = settings_of(user_id)
    layout = next((kind for _, _, kind, _ in rows if kind != 'all'), None) or layout_and_language(settings)[0]
    history = []
    for row in rows:
        result, _, keyboard_type, language = row
        layout = (result.user_learning_layout or layout) if keyboard_type == 'all' else keyboard_type
        history.append({
            'kind': 'lesson', 'name': names_in(website_language(settings), row)[0], 'layout': layout, 'language': language,
            'date': result.completed_at,
            'speed': result.score, 'accuracy': None if result.accuracy is None else round(result.accuracy),
            'old_speed': None, 'error_keys': error_keys_to_list(result.error_keys),
        })
    return history


def practice_history(user_id):
    """Everything typed besides lessons, oldest first. `old_speed` is about the user's own keyboard."""
    return [{
        'kind': result.kind, 'name': KINDS[result.kind], 'layout': result.layout, 'language': result.language,
        'date': result.created_at,
        'speed': result.score, 'accuracy': result.accuracy, 'old_speed': result.old_score,
        'error_keys': error_keys_to_list(result.error_keys),
        'story': result.story, 'chapter': result.chapter, 'passage': result.passage,
    } for result in PracticeResult.query.filter_by(user_id=user_id).order_by(PracticeResult.id)]


def json_object():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        practice_ns.abort(400, 'No data provided')
    return data


def is_place(story, chapter, passage):
    return (isinstance(story, str) and len(story) <= 50 and story.isascii() and story.replace('-', '').isalnum()
            and all(type(number) is int and 0 <= number < 10000 for number in (chapter, passage)))


def new_result(data, kind, story=None):
    story = story or data.get('story')
    place = [story, data.get('chapter'), data.get('passage')]
    if kind != 'story' or place[1:] == [None, None]:  # older versions of the website don't say which passage
        place = [None, None, None]
    elif not is_place(*place):
        practice_ns.abort(400, 'This place in the story does not exist.')

    def optional(name, high):
        return None if data.get(name) is None else round(bounded_number(data, name, high))
    layout = data.get('layout')
    if kind not in tuple(KINDS) or layout not in tuple(LAYOUTS):  # a tuple: a list from the browser must not crash it
        practice_ns.abort(400, 'This result is not possible.')
    return PracticeResult(
        user_id=session['user_id'], kind=kind, layout=layout,
        language=None if kind == 'story' else layout_and_language(settings_of(session['user_id']))[1],
        score=round(bounded_number(data, 'score', 400)),
        accuracy=round(bounded_number(data, 'accuracy', 100)),
        old_score=optional('old_score', 400), slowdown=optional('slowdown', 10000),
        error_keys=error_keys_to_text(data.get('error_keys')),
        story=place[0], chapter=place[1], passage=place[2],
    )


@practice_ns.route('/words')
class PracticeWords(Resource):
    @login_required
    def get(self):
        """The keys someone has learned on their new layout, and real words made of them."""
        settings = settings_of(session['user_id'])
        layout, language = layout_and_language(settings)
        known = known_keys(session['user_id'], settings, layout)
        all_words = [word for word in words_of(language) if len(word) > 2 and word.isalpha()]
        words = [word for word in all_words if set(word) <= known]
        needs_top_row = len(words) < FEWEST_WORDS
        if needs_top_row:
            known |= set(LAYOUTS[layout][1]) - {'^'}
            words = [word for word in all_words if set(word) <= known]
        return {
            'layout': layout,
            'keys': ''.join(sorted(known, key=keys_in_order(layout).index)),
            'words': words,
            'needs_top_row': needs_top_row,
            # For the old layout, which needs no lessons
            'all_words': all_words,
        }


@practice_ns.route('/weak-keys')
class WeakKeys(Resource):
    @login_required
    def get(self):
        """The keys missed most in recent results, or those in ?keys=, and words to practice them."""
        settings = settings_of(session['user_id'])
        layout, language = layout_and_language(settings)
        missed = missed_keys(session['user_id'], layout)
        possible = practicable_keys(layout)
        chosen = [key for key in dict.fromkeys(request.args.get('keys', '').lower()) if key in possible]
        missed = [(key, dict(missed).get(key, 0)) for key in chosen] if chosen else missed
        missed = missed[:WEAK_KEYS]
        keys = [key for key, _ in missed]
        known = known_keys(session['user_id'], settings, layout) | set(keys)
        words = finger_words([key for key in keys if key not in DIGITS], known, 32, words_of(language))
        # Too few words have Q, or J before its row is learned: fill up with the key next to others
        others = sorted((known if words else set(DIGITS)) - set(keys)) or keys
        for number in range(max(0, 24 - len(words)) if keys else 0):
            key, other = keys[number % len(keys)], others[number * 7 % len(others)]
            words.append((key * 3, key + other + key, other + key + other)[number // len(keys) % 3])
        return {'layout': layout, 'words': words,
                'keys': [{'key': key, 'missed': count} for key, count in missed]}


@practice_ns.route('/history')
class History(Resource):
    @login_required
    def get(self):
        """All results on all layouts, oldest first. The website calculates the statistics: it knows the
        time zone, and so on which day something was."""
        user_id = session['user_id']
        history = sorted(lesson_history(user_id) + practice_history(user_id), key=lambda result: result['date'])
        return [{**result, 'date': result['date'].isoformat() + 'Z'} for result in history]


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
    def get(self, story):
        """The best result for each passage of a chapter, on the layout being learned."""
        chapter = request.args.get('chapter', type=int)
        if not is_place(story, chapter, 0):
            practice_ns.abort(400, 'This place in the story does not exist.')
        results = (PracticeResult.query
                   .filter_by(user_id=session['user_id'], kind='story', story=story, chapter=chapter,
                              layout=learning_layout(session['user_id']))
                   .order_by(PracticeResult.score, PracticeResult.accuracy))
        best = {result.passage: result for result in results}  # the fastest comes last
        return [{'passage': passage, 'score': result.score, 'accuracy': result.accuracy,
                 'error_keys': error_keys_to_list(result.error_keys)}
                for passage, result in sorted(best.items())]

    @login_required
    def put(self, story):
        """Remembers the next passage to type. `result` is about the one just finished, if any, and says
        which one that was."""
        data = json_object()
        place = [data.get('chapter'), data.get('passage')]
        if not is_place(story, *place):
            practice_ns.abort(400, 'This place in the story does not exist.')
        result = data.get('result')
        # Seconds since it was typed, if the login had expired. Meanwhile, another browser can have gone on.
        typed_at = datetime.utcnow() - timedelta(seconds=bounded_number(data, 'age', 10 ** 9))
        for attempt in range(2):
            progress = StoryProgress.query.filter_by(user_id=session['user_id'], story=story).first()
            if not progress:
                progress = StoryProgress(user_id=session['user_id'], story=story)
                db.session.add(progress)
            if not progress.updated_at or progress.updated_at <= typed_at:
                progress.chapter, progress.passage = place
                progress.updated_at = typed_at
            if isinstance(result, dict):
                db.session.add(new_result(result, 'story', story))
            try:
                db.session.commit()
                break
            except IntegrityError:  # another browser started the same story at this moment
                db.session.rollback()
                if attempt:
                    raise
        return progress_to_dict(progress)
