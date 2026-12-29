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

# id, number at Project Gutenberg, title, author, year, genre, description, what a chapter heading looks
# like, how many chapters there are. A story without chapters has the words it begins with instead, and 1.
JEKYLL = ('STORY OF THE DOOR', 'SEARCH FOR MR. HYDE', 'DR. JEKYLL WAS QUITE AT EASE', 'THE CAREW MURDER CASE',
          'INCIDENT OF THE LETTER', 'INCIDENT OF DR. LANYON', 'INCIDENT AT THE WINDOW', 'THE LAST NIGHT',
          'DR. LANYON’S NARRATIVE', 'HENRY JEKYLL’S FULL STATEMENT OF THE CASE')
WILDE = ('The Happy Prince', 'The Nightingale and the Rose', 'The Selfish Giant', 'The Devoted Friend',
         'The Remarkable Rocket')
BOOKS = [
    ('dracula', 345, 'Dracula', 'Bram Stoker', 1897, 'Horror',
     'Letters and diaries about a count in Transylvania who never eats.', r'CHAPTER [IVXL]+', 27),
    ('the-war-of-the-worlds', 36, 'The War of the Worlds', 'H. G. Wells', 1898, 'Science Fiction',
     'Something from Mars lands in the English countryside.', r'[IVX]+\.', 27),
    ('the-adventures-of-sherlock-holmes', 1661, 'The Adventures of Sherlock Holmes', 'Arthur Conan Doyle', 1892, 'Mystery',
     'Twelve cases, each of them a story of its own.', r'[IVX]+\. [A-Z].+', 12),
    ('alices-adventures-in-wonderland', 11, "Alice's Adventures in Wonderland", 'Lewis Carroll', 1865, 'Fantasy',
     'A girl follows a rabbit down a hole.', r'CHAPTER [IVX]+\.', 12),
    ('the-time-machine', 35, 'The Time Machine', 'H. G. Wells', 1895, 'Science Fiction',
     'A dinner guest arrives late, back from the far future.', r'[IVX]+\.', 16),
    ('frankenstein', 84, 'Frankenstein', 'Mary Shelley', 1818, 'Horror',
     'A student makes a living being, and runs away from it.', r'(Letter|Chapter) \d+', 28),
    ('the-strange-case-of-dr-jekyll-and-mr-hyde', 43, 'The Strange Case of Dr. Jekyll and Mr. Hyde',
     'Robert Louis Stevenson', 1886, 'Horror',
     'A lawyer wonders why his friend trusts such an unpleasant man.', '|'.join(map(re.escape, JEKYLL)), 10),
    ('the-wonderful-wizard-of-oz', 55, 'The Wonderful Wizard of Oz', 'L. Frank Baum', 1900, 'Fantasy',
     'A storm carries a girl and her dog to a strange country.', r'Chapter [IVX]+', 24),
    ('a-christmas-carol', 46, 'A Christmas Carol', 'Charles Dickens', 1843, 'Ghost Story',
     'Three spirits visit a man who hates Christmas.', r'STAVE [IVX]+: .+', 5),
    ('the-happy-prince', 902, 'The Happy Prince and Other Tales', 'Oscar Wilde', 1888, 'Fairy Tales',
     'Five fairy tales, each of them a story of its own.', '|'.join(name + r'\.' for name in WILDE), 5),
    ('the-gift-of-the-magi', 7256, 'The Gift of the Magi', 'O. Henry', 1905, 'Romance',
     'Two people with no money look for Christmas presents.', 'One dollar and eighty-seven', 1),
    ('the-cask-of-amontillado', 1063, 'The Cask of Amontillado', 'Edgar Allan Poe', 1846, 'Horror',
     'A man leads his enemy to a rare wine.', 'The thousand injuries', 1),
    ('the-masque-of-the-red-death', 1064, 'The Masque of the Red Death', 'Edgar Allan Poe', 1842, 'Horror',
     'A prince gives a ball while a plague waits outside.', 'The “Red Death”', 1),
    ('the-monkeys-paw', 12122, "The Monkey's Paw", 'W. W. Jacobs', 1902, 'Horror',
     'Three wishes, and what they cost.', r'[IVX]+\.', 3),
    ('an-occurrence-at-owl-creek-bridge', 375, 'An Occurrence at Owl Creek Bridge', 'Ambrose Bierce', 1890, 'War',
     'A man is about to be hanged from a railroad bridge.', r'[IVX]+', 3),
    ('the-yellow-wallpaper', 1952, 'The Yellow Wallpaper', 'Charlotte Perkins Gilman', 1892, 'Horror',
     'A woman told to rest has only the wallpaper to look at.', 'It is very seldom', 1),
    ('the-velveteen-rabbit', 11757, 'The Velveteen Rabbit', 'Margery Williams', 1922, "Children's",
     'A toy rabbit wants to become real.', 'There was once', 1),
]

# The same in French: headings and the titles we give them, or what a heading with a number looks like. The
# last column is the heading of what comes after the story, where the book goes on.
LUPIN = {
    "L'ARRESTATION D'ARSÈNE LUPIN": "L'Arrestation d'Arsène Lupin", 'ARSÈNE LUPIN EN PRISON': 'Arsène Lupin en prison',
    "L'ÉVASION D'ARSÈNE LUPIN": "L'Évasion d'Arsène Lupin", 'LE MYSTÉRIEUX VOYAGEUR': 'Le Mystérieux Voyageur',
    'LE COLLIER DE LA REINE': 'Le Collier de la Reine', 'LE SEPT DE COEUR': 'Le Sept de coeur',
    'LE COFFRE-FORT DE MADAME IMBERT': 'Le Coffre-fort de madame Imbert', 'LA PERLE NOIRE': 'La Perle noire',
    'HERLOCK SHOLMÈS ARRIVE TROP TARD': 'Herlock Sholmès arrive trop tard',
}
DAUDET = {
    'LE SECRET DE MAITRE CORNILLE': 'Le Secret de maître Cornille', 'LA CHÈVRE DE M. SEGUIN': 'La Chèvre de M. Seguin',
    'LES ÉTOILES': 'Les Étoiles', 'LA MULE DU PAPE': 'La Mule du pape', 'LE CURÉ DE CUCUGNAN.': 'Le Curé de Cucugnan',
    'LES TROIS MESSES BASSES.': 'Les Trois Messes basses', "L'ÉLIXIR DU REVEREND PÈRE GAUCHER": "L'Élixir du révérend père Gaucher",
}
FRENCH_BOOKS = [
    ('le-tour-du-monde-en-quatre-vingts-jours', 800, 'Le Tour du monde en quatre-vingts jours', 'Jules Verne', 1872, 'Adventure',
     'A man bets that he can go around the world in eighty days.', r'[IVX]+', 37, 'FIN'),
    ('voyage-au-centre-de-la-terre', 4791, 'Voyage au centre de la Terre', 'Jules Verne', 1864, 'Adventure',
     'A professor and his nephew climb down a volcano, and keep going.', r'[IVXL]+', 45, None),
    ('arsene-lupin-gentleman-cambrioleur', 32854, 'Arsène Lupin, gentleman-cambrioleur', 'Maurice Leblanc', 1907, 'Mystery',
     'Nine adventures of a thief with excellent manners.', LUPIN, 9, 'TABLE DES MATIÈRES'),
    ('le-horla', 10775, 'Le Horla', 'Guy de Maupassant', 1887, 'Horror',
     'Something invisible lives in his house, and drinks his water at night.', {'LE HORLA': 'Le Horla'}, 1, 'AMOUR'),
    ('boule-de-suif', 10746, 'Boule de Suif', 'Guy de Maupassant', 1880, 'War',
     'Ten travelers flee a war in the same coach.', {'BOULE DE SUIF': 'Boule de Suif'}, 1, "L'Épave"),
    ('lettres-de-mon-moulin', 11770, 'Lettres de mon moulin', 'Alphonse Daudet', 1869, 'Short Stories',
     'Stories of Provence, told from an old windmill.', DAUDET, 7, None),
    ('la-chasse-galerie', 16210, 'La Chasse-galerie', 'Honoré Beaugrand', 1900, 'Folk Tales',
     "On New Year's Eve, lumberjacks fly home in a canoe, with the devil's help.", r'[IVX]+', 7, 'LE LOUP-GAROU'),
    ('maria-chapdelaine', 13525, 'Maria Chapdelaine', 'Louis Hémon', 1913, 'Country Life',
     'A young woman in the north of Quebec has to choose the life she wants.', r'CHAPITRE [IVX]+', 16, None),
]
# Two sentences with words for Black people that nobody should have to type
LEFT_OUT = re.compile(r'Le restaurant de l\'hôtel était confortable\.[^.]*\.[^.]*Nègres[^.]*\.|[^.!?]*négresse[^.!?]*[.!?]')

REPLACEMENTS = {'“': '"', '”': '"', '‘': "'", '’': "'", '—': ' - ', '–': '-', '…': '...', '£': 'L', '½': ' 1/2',
                'æ': 'ae', 'Æ': 'Ae', 'œ': 'oe', 'Œ': 'Oe', '°': ' degrees', '\u00a0': ' ', '\ufeff': ''}


def typeable(text):
    """Only characters that every layout of the website has."""
    text = re.sub(r'(?<=\w)--+(?=\w)', '—', text)
    for old, new in REPLACEMENTS.items():
        text = text.replace(old, new)
    text = unicodedata.normalize('NFKD', text)
    text = ''.join(character for character in text if not unicodedata.combining(character))
    text = re.sub(r'\[(Illustration|Picture|The moon|Wordsworth|Coleridge)[^\]]*\]', '', text).replace('_', '')
    text = re.sub(r'\s+', ' ', text).strip()
    text = re.sub(r'\.( \.)+', '...', text)
    strange = {character for character in text if not ' ' <= character <= '~'}
    if strange:
        sys.exit(f'No key for {strange} in: {text[:200]}')
    return text


FRENCH_LETTERS = 'àâæçéèêëîïôœùûüÿ'


def typeable_french(text):
    """With the accents that French uses, and a hyphen in front of what someone says."""
    text = re.sub(r'\[\w+\]', '', text)  # notes
    text = re.sub(r'\s+', ' ', text)
    text = re.sub(r'« ?| ?»', '"', text.replace('\u00a0', ' '))
    text = re.sub(r'\s*(--+|—)\s*', ' - ', text)
    for old, new in REPLACEMENTS.items():
        text = text.replace(old, new)
    text = unicodedata.normalize('NFC', text)
    text = ''.join(letter if letter.lower() in FRENCH_LETTERS else unicodedata.normalize('NFKD', letter)[0] for letter in text)
    text = re.sub(r'\.( ?\.){2,}', '...', text.replace('_', ''))
    text = re.sub(r' +([,;:!?.])', r'\1', LEFT_OUT.sub('', re.sub(r'\s+', ' ', text)))
    text = re.sub(r' -([,;:.!?])', r'\1', text)  # the second dash of a pair
    text = re.sub(r'([,;:!?])\1+', r'\1', text).strip()
    text = re.sub(r' -$', '', text)
    strange = {character for character in text if not ' ' <= character <= '~' and character.lower() not in FRENCH_LETTERS}
    if strange:
        sys.exit(f'No key for {strange} in: {text[:200]}')
    return text


BEGINNING = r'["\'(]*[A-Z0-9]'  # of a sentence
FRENCH_BEGINNING = r'(?:- )?["\'(]*[A-ZÀ-Þ0-9]'


def sentences(paragraph, beginning):
    """Cut after sentences, but not after Mr. and the like, and never longer than a passage."""
    pieces = re.split(r'(?<!\bMr\.)(?<!\bDr\.)(?<!\bSt\.)(?<!\bMrs\.)(?<!\bNo\.)(?<!\b[A-Z]\.)'
                      r'(?:(?<=[.!?])|(?<=[.!?]["\')]))\s+(?=' + beginning + ')', paragraph)
    for piece in pieces:
        while len(piece) > LONGEST:
            middle = piece[SHORTEST:LONGEST]
            cut = max((middle.rfind(mark) for mark in ('; ', ', ', ': ', ' - ')), default=-1)
            cut = SHORTEST + (cut + 1 if cut >= 0 else middle.rfind(' '))
            yield piece[:cut].strip()
            piece = piece[cut:].strip()
        if piece:
            yield piece


def passages(paragraphs, beginning=BEGINNING):
    result = ['']
    for paragraph in paragraphs:
        for sentence in sentences(paragraph, beginning):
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
    text = text.replace('\nHERE was once', '\nThere was once')  # the first letter was a picture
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
NOT_THE_STORY = r'[IVX]+\.|BOOK [A-Z ]+\.?|\[later editions.*|(\* ?)+|Printed by BALLANTYNE.*'


def chapters(text, heading, count):
    """[title, paragraphs] for each chapter. The table of contents looks like chapters without text."""
    found = []
    blocks = [block.strip('\n') for block in re.split(r'\n\s*\n', body(text)) if block.strip()]
    if count == 1:
        start = next(index for index, block in enumerate(blocks) if block.strip().startswith(heading))
        # Lines in the middle of the page are captions of pictures
        blocks, found = [block for block in blocks[start:] if not block.startswith(' ' * 10)], [[[''], []]]
    for block in blocks:
        lines = [line.strip() for line in block.split('\n')]
        if found and re.fullmatch(r'_?THE END_?\.?', ' '.join(lines)):
            break  # advertisements come after it
        if count > 1 and re.fullmatch(heading, lines[0]) and len(lines) <= 3:
            found.append([lines, []])
        elif found and not re.fullmatch(NOT_THE_STORY, ' '.join(lines)):
            found[-1][1].append(block)
    return [chapter for chapter in found if len(' '.join(chapter[1])) > 300]


def french_chapters(text, heading, count, after):
    """[title, paragraphs] for each chapter of a French book."""
    found, is_inside = [], False
    for block in re.split(r'\n\s*\n', body(text)):
        if re.search('[\u16a0-\u16ff]', block):
            continue  # runes, which the text also gives in our letters
        line = ' '.join(block.replace('_', '').split())
        if after and found and len(found[-1][1]) > 2 and re.match(re.escape(after), line):  # not on a title page
            is_inside = False
            if len(found) >= count:
                break
        if isinstance(heading, dict):
            title = heading.get(line)
            is_heading = title is not None
            # Headings of other stories, and lines below ours such as "Conte de Noël"
            is_other = line.isupper() and len(line) > 6 and '«' not in line
        else:
            title = f'Chapitre {len(found) + 1}'
            is_heading = bool(re.fullmatch(heading, line))
            is_other = line.isupper() and len(line) > 12 and '«' not in line
        if is_heading:
            found.append([title, []])
            is_inside = True
        elif is_other or (is_inside and not found[-1][1] and sum(letter.isupper() for letter in line) > len(line) / 2):
            is_inside = is_inside and (not isinstance(heading, dict) or not found[-1][1])
        elif is_inside and not re.fullmatch(r'[IVX]+\.?|(\* ?)+|FIN\.?|\[(\d+\]|Note |Illustration).*', line):
            found[-1][1].append(block)
    return [chapter for chapter in found if len(' '.join(chapter[1])) > 300]


def french_story(folder, story, number, title, heading, count, after):
    """Writes the chapters of a French book and returns what the list of stories says about them."""
    found = french_chapters((folder / f'pg{number}.txt').read_text(encoding='utf-8'), heading, count, after)
    if len(found) != count:
        sys.exit(f'{title}: found {len(found)} chapters instead of {count}: {[name for name, _ in found]}')
    (TEXTS / story).mkdir(parents=True)
    entries = []
    for index, (name, blocks) in enumerate(found, 1):
        texts = passages([typeable_french(block) for block in blocks if typeable_french(block)], FRENCH_BEGINNING)
        (TEXTS / story / f'{index}.json').write_text(json.dumps(texts, indent=0, ensure_ascii=False) + '\n', encoding='utf-8')
        entries.append({'title': f'{index}. {name}' if isinstance(heading, dict) and count > 1 else name, 'passages': len(texts)})
    return entries


def main(folder):
    if TEXTS.exists():
        shutil.rmtree(TEXTS)
    listing = []
    for story, number, title, author, year, genre, description, heading, count in BOOKS:
        found = chapters((folder / f'pg{number}.txt').read_text(encoding='utf-8'), heading, count)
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
            elif story in ('the-strange-case-of-dr-jekyll-and-mr-hyde', 'the-happy-prince'):
                name = lines[0]
            elif story == 'a-christmas-carol':
                name = lines[0].split(':', 1)[1]
            name = title_case(typeable(name)).rstrip('.')
            title_of_chapter = f'{index}. {name}'
            if story == 'frankenstein':  # it counts letters and chapters apart
                title_of_chapter = lines[0]
            elif not name:
                title_of_chapter = title if count == 1 else f'Part {index}'
            texts = passages([typeable(block) for block in blocks if typeable(block)])
            (TEXTS / story / f'{index}.json').write_text(json.dumps(texts, indent=0) + '\n')
            entries.append({'title': title_of_chapter, 'passages': len(texts)})
        listing.append({'id': story, 'language': 'en', 'title': title, 'author': author, 'year': year, 'genre': genre, 'description': description,
                        'chapters': entries})
        print(f'{title}: {len(entries)} chapters, {sum(entry["passages"] for entry in entries)} passages')
    for story, number, title, author, year, genre, description, heading, count, after in FRENCH_BOOKS:
        entries = french_story(folder, story, number, title, heading, count, after)
        listing.append({'id': story, 'language': 'fr', 'title': title, 'author': author, 'year': year, 'genre': genre,
                        'description': description, 'chapters': entries})
        print(f'{title}: {len(entries)} chapters, {sum(entry["passages"] for entry in entries)} passages')
    LIST.write_text(json.dumps(listing, indent=1, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    main(Path(sys.argv[1]))
