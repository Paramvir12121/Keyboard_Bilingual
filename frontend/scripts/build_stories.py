"""Turns books from Project Gutenberg into the stories of the website.

    python3 build_stories.py FOLDER

FOLDER holds the plain text files, named like pg345.txt. Writes public/story-texts, one file per
chapter, and src/pages/stories/stories.json, the list of stories.

Only for books whose copyright has ended. People's places in a story are numbers of chapters and
passages, so changing how a published story is cut moves everyone who is reading it.
"""
import json
import re
import shutil
import sys
import unicodedata
from pathlib import Path

FRONTEND = Path(__file__).resolve().parents[1]
TEXTS = FRONTEND / 'public' / 'story-texts'
LIST = FRONTEND / 'src' / 'pages' / 'stories' / 'stories.json'

SHORTEST, LONGEST = 120, 280  # letters in a passage: about a minute for a beginner

# id, number at Project Gutenberg, title, author, year, description, what a chapter heading looks like,
# how many chapters there are
BOOKS = [
    ('dracula', 345, 'Dracula', 'Bram Stoker', 1897,
     'Letters and diaries about a count in Transylvania who never eats.', r'CHAPTER [IVXL]+', 27),
    ('the-war-of-the-worlds', 36, 'The War of the Worlds', 'H. G. Wells', 1898,
     'Something from Mars lands in the English countryside.', r'[IVX]+\.', 27),
    ('the-adventures-of-sherlock-holmes', 1661, 'The Adventures of Sherlock Holmes', 'Arthur Conan Doyle', 1892,
     'Twelve cases, each of them a story of its own.', r'[IVX]+\. [A-Z].+', 12),
    ('alices-adventures-in-wonderland', 11, "Alice's Adventures in Wonderland", 'Lewis Carroll', 1865,
     'A girl follows a rabbit down a hole.', r'CHAPTER [IVX]+\.', 12),
    ('the-time-machine', 35, 'The Time Machine', 'H. G. Wells', 1895,
     'A dinner guest arrives late, back from the far future.', r'[IVX]+\.', 16),
]

REPLACEMENTS = {'“': '"', '”': '"', '‘': "'", '’': "'", '—': ' - ', '–': '-', '…': '...', '£': 'L', '½': ' 1/2',
                'æ': 'ae', 'Æ': 'Ae', 'œ': 'oe', 'Œ': 'Oe', '°': ' degrees', '\u00a0': ' ', '\ufeff': ''}


def typeable(text):
    """Only characters that every layout of the website has."""
    text = re.sub(r'(?<=\w)--+(?=\w)', '—', text)
    for old, new in REPLACEMENTS.items():
        text = text.replace(old, new)
    text = unicodedata.normalize('NFKD', text)
    text = ''.join(character for character in text if not unicodedata.combining(character))
    text = re.sub(r'\[Illustration[^\]]*\]', '', text).replace('_', '')
    text = re.sub(r'\s+', ' ', text).strip()
    text = re.sub(r'\.( \.)+', '...', text)
    strange = {character for character in text if not ' ' <= character <= '~'}
    if strange:
        sys.exit(f'No key for {strange} in: {text[:200]}')
    return text


def sentences(paragraph):
    """Cut after sentences, but not after Mr. and the like, and never longer than a passage."""
    pieces = re.split(r'(?<!\bMr\.)(?<!\bDr\.)(?<!\bSt\.)(?<!\bMrs\.)(?<!\bNo\.)(?<!\b[A-Z]\.)'
                      r'(?:(?<=[.!?])|(?<=[.!?]["\')]))\s+(?=["\'(]*[A-Z0-9])', paragraph)
    for piece in pieces:
        while len(piece) > LONGEST:
            middle = piece[SHORTEST:LONGEST]
            cut = max((middle.rfind(mark) for mark in ('; ', ', ', ': ', ' - ')), default=-1)
            cut = SHORTEST + (cut + 1 if cut >= 0 else middle.rfind(' '))
            yield piece[:cut].strip()
            piece = piece[cut:].strip()
        if piece:
            yield piece


def passages(paragraphs):
    result = ['']
    for paragraph in paragraphs:
        for sentence in sentences(paragraph):
            joined = f'{result[-1]} {sentence}'.strip()
            # Together if it fits, and if one of them would be too short alone
            if len(joined) <= LONGEST or (min(len(result[-1]), len(sentence)) < 40 and len(joined) <= LONGEST + 60):
                result[-1] = joined
            else:
                result.append(sentence)
    return [passage for passage in result if passage]


def body(text):
    """The book without what Project Gutenberg adds before and after it."""
    text = text.replace('\r\n', '\n')
    start = re.search(r'\*\*\* ?START OF TH.*?\*\*\*', text, re.S)
    end = re.search(r'\*\*\* ?END OF TH', text)
    if not start or not end:
        sys.exit('This does not look like a book from Project Gutenberg.')
    return text[start.end():end.start()]


ROMAN = {'I': 1, 'V': 5, 'X': 10, 'L': 50}


def number_of(heading):
    numeral = re.search(r'\b([IVXL]+)\b(?=\.|$|\s)', heading).group(1)
    values = [ROMAN[letter] for letter in numeral]
    return sum(-value if value < max(values[index:]) else value for index, value in enumerate(values))


def title_case(text):
    small = {'a', 'an', 'and', 'at', 'by', 'for', 'from', 'in', 'of', 'on', 'the', 'to', 'with'}
    words = text.lower().split()
    return ' '.join(word if index and word in small else re.sub('(^[^a-z]*|-)[a-z]', lambda start: start.group().upper(), word)
                    for index, word in enumerate(words))


# Between chapters, or after the last one: numbers of sections, parts of the book, notes on editions
NOT_THE_STORY = r'[IVX]+\.|BOOK [A-Z ]+\.?|\[later editions.*'


def chapters(text, heading):
    """[title, paragraphs] for each chapter. The table of contents looks like chapters without text."""
    found = []
    blocks = [block.strip('\n') for block in re.split(r'\n\s*\n', body(text)) if block.strip()]
    for block in blocks:
        lines = [line.strip() for line in block.split('\n')]
        if found and re.fullmatch(r'_?THE END_?\.?', ' '.join(lines)):
            break  # advertisements come after it
        if re.fullmatch(heading, lines[0]) and len(lines) <= 3:
            found.append([lines, []])
        elif found and not re.fullmatch(NOT_THE_STORY, ' '.join(lines)):
            found[-1][1].append(block)
    return [chapter for chapter in found if len(' '.join(chapter[1])) > 2000]


def main(folder):
    if TEXTS.exists():
        shutil.rmtree(TEXTS)
    listing = []
    for story, number, title, author, year, description, heading, count in BOOKS:
        found = chapters((folder / f'pg{number}.txt').read_text(encoding='utf-8'), heading)
        if len(found) != count:
            sys.exit(f'{title}: found {len(found)} chapters instead of {count}: {[lines for lines, _ in found]}')
        (TEXTS / story).mkdir(parents=True)
        entries = []
        for index, (lines, blocks) in enumerate(found, 1):
            name = ' '.join(lines[1:])
            if not name and heading == r'CHAPTER [IVXL]+':  # Dracula has the title in the next paragraph
                name, blocks = blocks[0], blocks[1:]
            if story == 'the-adventures-of-sherlock-holmes':
                name = lines[0].split('. ', 1)[1]
            name = title_case(typeable(name)).rstrip('.')
            texts = passages([typeable(block) for block in blocks if typeable(block)])
            (TEXTS / story / f'{index}.json').write_text(json.dumps(texts, indent=0) + '\n')
            entries.append({'title': f'{index}. {name}', 'passages': len(texts)})
        listing.append({'id': story, 'title': title, 'author': author, 'year': year, 'description': description,
                        'chapters': entries})
        print(f'{title}: {len(entries)} chapters, {sum(entry["passages"] for entry in entries)} passages')
    LIST.write_text(json.dumps(listing, indent=1) + '\n')


if __name__ == '__main__':
    main(Path(sys.argv[1]))
