"""Creates any missing tables, columns and indexes, brings the lessons up to date and closes the tables
to Supabase's public API. Safe to run again. deploy.sh runs it on Cloud Run before each new
version of the backend.

    python setup_database.py

It uses the same settings as the app. Lessons are matched by language, layout and title and changed
in place, so results that users saved stay attached to them. If a lesson exists twice, which
happened when more than one of the old mock*.py scripts was run, the copies are merged and
their results move to the one that stays. No results are deleted.
"""
from collections import defaultdict
from pathlib import Path

from sqlalchemy.schema import CreateColumn, CreateIndex

from exts import db
from lesson_data import all_lessons
from models import Lesson, Setting, UserLesson


def create_missing():
    db.create_all()  # leaves tables that exist as they are, also without a new index
    add_missing_columns()
    remove_second_settings()
    for table in db.metadata.tables.values():
        for index in table.indexes:
            # Not checkfirst: SQLAlchemy can't see the indexes on lower(...) in every database
            with db.engine.begin() as connection:
                connection.execute(CreateIndex(index, if_not_exists=True))


def add_missing_columns():
    inspector = db.inspect(db.engine)
    name_of = db.engine.dialect.identifier_preparer.format_table
    with db.engine.begin() as connection:
        for table in db.metadata.tables.values():
            existing = {column['name'] for column in inspector.get_columns(table.name)}
            for column in table.columns:
                if column.name not in existing:
                    definition = CreateColumn(column).compile(dialect=db.engine.dialect)
                    connection.execute(db.text(f'ALTER TABLE {name_of(table)} ADD COLUMN {definition}'))


def remove_second_settings():
    """Two first requests at the same moment could each create settings for a user. Keeps the ones with a
    placement, which is what people would have to do again, or else the older ones."""
    kept = set()
    for settings in Setting.query.order_by(Setting.placement == '', Setting.id):
        if settings.user_id in kept:
            db.session.delete(settings)
        kept.add(settings.user_id)
    db.session.commit()


def sync_lessons():
    existing = defaultdict(list)
    for lesson in Lesson.query.order_by(Lesson.id):
        existing[lesson.language, lesson.keyboard_type, lesson.title].append(lesson)

    added = updated = merged = 0
    for data in all_lessons():
        # A lesson with a new name keeps its results
        matches = [lesson for title in (data['title'], data.pop('former_title')) if title
                   for lesson in existing.pop((data['language'], data['keyboard_type'], title), [])]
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


def close_public_api():
    """Runs supabase_rls.sql, if this is a Supabase database. The file explains what it does."""
    if db.engine.dialect.name != 'postgresql':
        return False
    if db.session.execute(db.text("select to_regrole('anon')")).scalar() is None:
        return False
    db.session.commit()
    sql = Path(__file__).with_name('supabase_rls.sql').read_text(encoding='utf-8')
    connection = db.engine.raw_connection()  # SQLAlchemy would take the % signs for parameters
    try:
        connection.cursor().execute(sql)
        connection.commit()
    finally:
        connection.close()
    return True


if __name__ == '__main__':
    from run import app

    with app.app_context():
        create_missing()
        counts = sync_lessons()
        closed = close_public_api()
    print('Tables are ready. Lessons:', ', '.join(f'{count} {what}' for what, count in counts.items()))
    if closed:
        print("The tables can't be read through Supabase's public API.")
