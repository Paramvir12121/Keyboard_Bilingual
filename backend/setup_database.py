"""Creates any missing tables and indexes and brings the lessons up to date. Safe to run again.

    python setup_database.py

It uses the same settings as the app. Lessons are matched by layout and title and changed in
place, so results that users saved stay attached to them. If a lesson exists twice, which
happened when more than one of the old mock*.py scripts was run, the copies are merged and
their results move to the one that stays. No results are deleted.
"""
from collections import defaultdict

from exts import db
from lesson_data import all_lessons
from models import Lesson, UserLesson


def create_missing():
    db.create_all()  # leaves tables that exist as they are, also without a new index
    for table in db.metadata.tables.values():
        for index in table.indexes:
            index.create(db.engine, checkfirst=True)


def sync_lessons():
    existing = defaultdict(list)
    for lesson in Lesson.query.order_by(Lesson.id):
        existing[lesson.keyboard_type, lesson.title].append(lesson)

    added = updated = merged = 0
    for data in all_lessons():
        matches = existing.pop((data['keyboard_type'], data['title']), [])
        if not matches:
            db.session.add(Lesson(**data))
            added += 1
            continue
        lesson, *copies = matches
        for name, value in data.items():
            setattr(lesson, name, value)
        updated += db.session.is_modified(lesson)
        for copy in copies:
            UserLesson.query.filter_by(lesson_id=copy.id).update({'lesson_id': lesson.id})
            Lesson.query.filter_by(id=copy.id).delete()
            merged += 1
    db.session.commit()
    others = sum(len(lessons) for lessons in existing.values())
    return {'added': added, 'updated': updated, 'merged': merged, 'left as they were': others}


if __name__ == '__main__':
    from run import app

    with app.app_context():
        create_missing()
        counts = sync_lessons()
    print('Tables are ready. Lessons:', ', '.join(f'{count} {what}' for what, count in counts.items()))
