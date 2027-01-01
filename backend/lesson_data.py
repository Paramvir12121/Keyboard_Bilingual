"""The lessons for every layout, worked out from where its keys are.

Lessons only use keys that have been taught: a lesson's own keys, plus those of the lessons
before it. setup_database.py writes them to the database.
"""
import re
from collections import Counter
from functools import lru_cache
from itertools import permutations
from random import Random

import extra_texts
import french_texts
from mindful_texts import BOTTOM_ROW_TEXTS, PRACTICE_TEXTS, ROW_FOCUS, ROW_TEXTS

# The ten typing keys of the home, top and bottom row, from left to right.
# The frontend has the same layouts in frontend/src/components/keyboard/keyboardLayouts.js.
LAYOUTS = {
    'qwerty': ('asdfghjkl;', 'qwertyuiop', 'zxcvbnm,./'),
    'colemak': ('arstdhneio', 'qwfpgjluy;', 'zxcvbkm,./'),
    'colemakdh': ('arstgmneio', 'qwfpbjluy;', 'xcdvzkh,./'),
    'dvorak': ('aoeuidhtns', "',.pyfgcrl", ';qjkxbmwvz'),
    'workman': ('ashtgyneoi', 'qdrwbjfup;', 'zxmcvkl,./'),
    'azerty': ('qsdfghjklm', 'azertyuiop', 'wxcvbn,;:!'),
    'bepo': ('auie,ctsrn', 'bépoè^vdlj', "àyx.k'qghf"),
    'canada': ('asdfghjkl;', 'qwertyuiop', 'zxcvbnm,.é'),
    'canadamulti': ('asdfghjkl;', 'qwertyuiop', 'zxcvbnm,.é'),
}
# Further letters of a row, for the little fingers. Only BÉPO has any.
MORE_KEYS = {'bepo': ('mç', 'zw', 'ê')}
# Accents that aren't on the three rows, or take two keys
ACCENT_KEYS = {
    'azerty': 'éèçàùêâîôûëï', 'bepo': 'âîôû', 'canada': 'èàùçêâîôûëï', 'canadamulti': 'èàùçêâîôûëï',
}
LAYOUT_NAMES = {
    'qwerty': 'QWERTY', 'colemak': 'Colemak', 'colemakdh': 'Colemak DH', 'dvorak': 'Dvorak', 'workman': 'Workman',
    'azerty': 'AZERTY', 'bepo': 'BÉPO', 'canada': 'Canadian French', 'canadamulti': 'Canadian Multilingual',
}
LANGUAGES = ('en', 'fr')  # as in LANGUAGES in frontend/src/i18n/language.js

ROWS = ('Home Row', 'Top Row', 'Bottom Row')
TOPICS = (*ROWS, 'Accents', 'Letter Groups', 'Capital Letters', 'Punctuation', 'Numbers', 'Mindful Practice', 'Speed Test')  # the website translates them
# Which of the ten keys each part of a row teaches
PARTS = {
    'Left Side': ('Left Four Keys', (0, 1, 2, 3)),
    'Right Side': ('Right Four Keys', (6, 7, 8, 9)),
    'Middle': ('Middle Four Keys', (2, 3, 6, 7)),
    'Complete': (None, tuple(range(10))),
}
# The subtopic of calm, connected texts. The website doesn't shuffle the words of these lessons.
MINDFUL = 'Mindful'
SENTENCES = 'Sentences'  # also in their order
# Which columns of keys the fingers of each hand press, from the little finger to the index finger
FINGERS = {
    'Left': ((0,), (1,), (2,), (3, 4)),
    'Right': ((9,), (8,), (7,), (6, 5)),
}
PRACTICE_TITLES = tuple(title for title, _, _ in PRACTICE_TEXTS)
# The order within Mindful Practice: posture first, then each hand, then attention
MINDFUL_ORDER = (*PRACTICE_TITLES[:3], *(f'Finger by Finger, {hand} Hand' for hand in FINGERS), *PRACTICE_TITLES[3:])
FRENCH_PRACTICE_TITLES = tuple(title for title, _, _ in french_texts.PRACTICE_TEXTS)
FRENCH_MINDFUL_ORDER = (*FRENCH_PRACTICE_TITLES[:3],
                        *(f'Doigt par doigt, main {hand}' for hand in french_texts.HANDS.values()),
                        *FRENCH_PRACTICE_TITLES[3:])
LESSON_LENGTH = 40  # words
DIFFICULTIES = ('easy', 'medium', 'hard')

WORDS = """
the of and to a in is it that was for on are as with his they at be this from have or by one had not but
what all were when we there can an your which their said if do will each about how up out them then she
many some so these would other into has more her two like him see time could no make than first been its
who now people my made over did down only way find use may water long little very after words called just
where most know get through back much before go good new write our me man too any day same right look think
also around another came come work three word must because does part even place well such here take why
things help put years different away again off went old number great tell men say small every found still
between name should home big give air line set own under read last never us left end along while might next
sound below saw something thought both few those always looked show large often together asked house world
going want school important until form food keep children feet land side without boy once animals life
enough took sometimes four head above kind began almost live page got earth need far hand high year mother
light parts country father let night following picture being study second eyes soon times story boys since
white days ever paper hard near sentence better best across during today others however sure means knew try
told young miles sun ways thing whole hear example heard several change answer room sea against top turned
learn point city play toward five using himself usually money seen car morning given trees really body
upon family later turn move face door cut done group true leave color red friend became wind question easy
happy black song river ran able rest music horses mark book letter mountain young talk list feel bird
direct pose ship area half rock order fire south problem piece passed king town unit figure certain field
travel wood hold voice power fall inch map farm pull cold north vowel cry dark machine note wait plan star
box noun rain ground fast table base wheel force blue object rule deep moon island foot system busy test
record boat common gold possible plane age dry wonder laugh thousand ago check game shape yes hot miss
brought heat snow bed bring sit perhaps fill east weight language among
glass glad flag flash salad ask asks lad lads dad dads sad add adds fad fads half hall halls shall falls
flask slash dash gas gala saga alas salsa lass hash sash ash lash aha flags lag jag a as
tea eat ate seat east seats tease state taste stare tears rats star start tart arts tsar art rat tar sat
stats strata attar data test nest none noon neon nine one ion no on in inn eon onion noise nose tone
notes stone tones ones onset tennis sense tense teens sent net tent sets ease tree trees steer street rest
rent earn train rain ratio stain saint roast store sort shore short heart earth hear share trash these
those shoes shows hosts ghost host shot toast coast hat hats has hash gasp gash tang sang song gang
neat eaten heat heaten sheet teeth tooth oath that this thin thing think tin tint hint hits nuts nut
unto onto audio dish dust duet due did die died dine dined idea ideas inside aside outside sound sounds
noted hand hands stand stood shade hide hidden sudden united student studio session distance soda soon
tidy tiny guys guy guess gone gets eggs egg ego goes goose tog toy toys any easy yes says say stay essay
shy hey they yeast system style eye eyes hungry agony nothing night tonight things ago again gain
quick quiet quite queen quote quiz equal equip square squad quest request liquid unique
wrap wash wave way wet wide width wife wild win wing wire wise wish wolf worry worth wrote wrong
fresh free frame flower flow float flat fit five fix fifty fifth file film final fine finger first fish
pop pip pipe piper paper puppy poppy pop pup up upper supper proper prop poor pour power peer pepper
pure purple put pretty price pride print prize type typing property poetry
report repeat repair reply require retire rewrite route rope rip ripe write writer writers witty
were we weep sweep sweet tweet wet wit quip your you youth yet yore toy try tour true tier tire tower
joy join joke joint jet jump just job jar jacket judge juice jungle junior journey injury enjoy major
kick kid kids king kiss kit kitchen knee knife knock know known knot sky skill ski silk milk bank thank
book cook look hook lock luck lucky duck rock clock black track trick stick week weeks keep kept key keys
exact exam example excite exit extra expect expert explain explore export express text next box fox fix
mix six sixty tax taxi wax relax index complex luxury oxygen
zero zone zoo zoom size prize dozen frozen freeze breeze lazy crazy amaze maze gaze jazz fuzzy dizzy
buzz fizz puzzle zebra pizza citizen horizon bronze
above active advice brave cave clever cover curve dive drive eleven ever every five gave give glove heavy
invite level live lively love move movie navy nerve never novel oven over river save seven silver sleeve
solve vacuum valley value van vary vast verb very vest view village visit vivid vocal voice volume vote
baby back bad bag bake ball banana band bar bargain barn basket bath beach bean bear beat bee begin
bell bend benefit berry best bet bike bill bit bite blank blend block blow board bob bomb bone boot born
bottle bottom bowl brain branch bread break bridge brief bright broad broom brother brown brush bubble
bucket budget build burn bus bush button buy cab cabin cable crab cube club job bulb
cake calm camp candle cap car card care carry case cash cat catch cause ceiling cell center chair chalk
chance chart chat cheap cheese chef chest chicken child choice choose circle civic class clean clear
climb cloth cloud coach coat code coffee coin cold comic cool copy corn corner cost count couple course
cousin cow cream crisp cross crowd crown cup curl custom cycle
mad magic mail main man map march market mask match math meal meat medal meet melon melt member memory
menu metal method middle mile mind mine minute mirror model moment month mood more most mouse mouth mud
mug mum museum number summer hammer drum dream game name same some come home time comma command
nab nap neck needle nice noble noodle north novel nurse
hello help helmet hill hobby holiday honey hope horn hotel hour human humor hurry
act actor add age aim ale all allow alone also angle ankle apple april arm army art ask aunt autumn
lake lamp land laptop late law layer lead leaf learn leg lemon less lesson lift light limit lion lip
listen loan local log loop loose lose lost loud lovely low loyal lunch
sad safe salt sand scale school science score sea seed seek sell send shadow shape sharp shelf shine
shirt shop show shut sign simple sing sink sister skin sleep slice slow smart smell smile smoke smooth
soap soft soil solid soup space spare speak speed spell spend spice spoon sport spot spring staff stage
stamp steam steel step still stop storm stove strong such sugar suit sunny supply sure swim switch
table tail tale tall tank tape task teach team tell ten thick third thread throw ticket tie tiger tile
tip title toe tomato tool total touch tour towel trade traffic travel trip truck trust truth tube twelve
twenty twice twin
under uncle uniform union until update use used useful user usual gulp gull pull full plug glue gluey
ugly july jelly fully folly lull lullaby gully guilty lily yell yellow you
don't can't isn't it's that's let's we're you're they're didn't won't what's she's he's i'm i'll we'll
""".split()
WORDS = list(dict.fromkeys(WORDS))  # without repeats, in the same order

# Letter patterns that must never appear in a drill
RUDE = ('ass', 'kkk', 'shat', 'shit', 'tit')

SPEED_TESTS = [
    ('Common Words: Beginner', 'easy',
     'Test your typing speed on the most common words in English. Suitable for beginners.',
     'the of and to a in that is was he for it with as his on be at by i '
     'this had not are but from or have an they'),
    ('Common Words: Intermediate', 'medium',
     'Test your typing speed on slightly more advanced common words in English.',
     'which you were her we there can all their has been when who will more '
     'if no out so said what up its about into than them these then some'),
    ('Common Words: Advanced', 'hard',
     'Test your typing speed on longer common words in English.',
     'would like him just over most even find people through between another because '
     'different important children without together example several question however '
     'thought against something country sentence mountain language distance'),
]

FORMER_SPEED_TESTS = {
    **{f'Common Words: {level}': f'Speed Test - Common Words ({level})' for level in ('Beginner', 'Intermediate', 'Advanced')},
    **{f'Mots courants\u00a0: {level}': f'Test de vitesse, mots courants ({level})' for level in ('débutant', 'intermédiaire', 'avancé')},
}


def keys_in_order(layout):
    """Every key that lessons teach on a layout. An accented letter that takes two keys counts as one."""
    keys = ''.join((*LAYOUTS[layout], *MORE_KEYS.get(layout, ()), ACCENT_KEYS.get(layout, '')))
    return keys.replace('^', '')


def words_of(language):
    return french_texts.WORDS if language == 'fr' else WORDS


def drills(keys, lengths, rude=RUDE):
    """Patterns such as 'as', 'asa' and 'asdf' that use nothing but the given keys."""
    patterns = {
        1: [key * 3 for key in keys] + [key * 2 for key in keys],
        2: [''.join(pair) for pair in permutations(keys, 2)],
        3: [a + b + a for a, b in permutations(keys, 2)],
        4: [''.join(four) for four in permutations(keys, 4)],
    }
    return [text for length in lengths for text in patterns[length]
            if not any(bad in text for bad in rude)]


def rolls(row):
    """Neighbouring keys in one go, there and back, for a row that makes no words: AZERTY's home row has no vowels."""
    threes = [row[place:place + 3] for place in range(len(row) - 2)]
    pairs = [left + right for left, right in zip(row, reversed(row)) if left != right]
    return [text for three, pair in zip(threes, pairs) for text in (three, pair, three[::-1])] + [row[:4], row[-4:]] * 3


@lru_cache(maxsize=None)
def characters_of(word):
    return frozenset(word)


def words_with(key, known, words=WORDS):
    """Real words that contain `key` and otherwise only use keys from `known`."""
    typeable = [word for word in words if characters_of(word) <= known]
    if key.isalpha() or key == "'":
        return [word for word in typeable if key in word]
    longer = [word for word in typeable if len(word) > 2]
    if key == '/':
        return [f'{first}/{second}' for first, second in zip(longer, longer[1:])]
    return [word + key for word in longer]


def real_words(focus, known, count, skip=(), words=WORDS):
    """Up to `count` words that give every key in `focus` an equal turn."""
    queues = [[word for word in words_with(key, known, words) if word not in skip] for key in focus]
    # Different starting points, so that ';' and ',' don't both follow the same words
    queues = [queue[place * 7 % len(queue):] + queue[:place * 7 % len(queue)]
              for place, queue in enumerate(queues) if queue]
    chosen = []
    while any(queues) and len(chosen) < count:
        for queue in queues:
            while queue and queue[0] in chosen:
                queue.pop(0)
            if queue and len(chosen) < count:
                chosen.append(queue.pop(0))
    return chosen


LETTERS = r"(?:[^\W\d_]|')+"


def finger_words(keys, known, count, words=WORDS):
    """Up to `count` words that keep the finger of these keys busy, with every key in turn."""
    def share(word):
        return sum(character in keys for character in word) / len(word)
    queues = [sorted((word for word in words_with(key, known, words) if len(word) > 2), key=share, reverse=True)
              for key in keys]
    chosen, used = [], set()
    while any(queues) and len(chosen) < count:
        for queue in queues:
            # 'pop', 'pop;' and 'pop/pip' count as the same word
            while queue and used & set(re.findall(LETTERS, queue[0])):
                queue.pop(0)
            if queue and len(chosen) < count:
                chosen.append(queue.pop(0))
                used |= set(re.findall(LETTERS, chosen[-1]))
    return chosen


@lru_cache
def steady_finger_words(keys, known, count, language):
    """finger_words that are the same each time, so that they have to be found only once."""
    return tuple(finger_words(keys, known, count, TEXTS[language].words))


class English:
    """What the lessons say. French has the same methods."""
    code = 'en'
    words = WORDS
    rude = RUDE
    layout_names = LAYOUT_NAMES
    row_focus = ROW_FOCUS
    row_texts = {**ROW_TEXTS, 'canada': ROW_TEXTS['qwerty'], 'canadamulti': ROW_TEXTS['qwerty']}
    bottom_row_texts = BOTTOM_ROW_TEXTS
    practice_texts = PRACTICE_TEXTS
    mindful_order = MINDFUL_ORDER
    speed_tests = SPEED_TESTS
    accents = {}
    accent_names = french_texts.ACCENTS_IN_ENGLISH

    @staticmethod
    def list_of(keys):
        names = [key.upper() for key in keys]
        return f"{' '.join(names[:-1])} and {names[-1]}" if len(names) > 1 else names[0]

    @staticmethod
    def former_title(topic, part, number):
        """What the lesson was called before its name said which keys it has. setup_database.py finds it by this."""
        name = PARTS[part][0]
        return f'{topic} {name} Lesson {number}' if name else f'Complete {topic} Lesson {number}'

    steps = ('First Steps: {keys}', 'Patterns: {keys}', 'Words: {keys}', 'More Patterns: {keys}')
    whole_row = 'Whole {row}: {keys}'
    whole_row_again = 'Whole {row}: Review'

    @staticmethod
    def former_mindful_title(topic, number):
        return f'Mindful {topic} Lesson {number}'

    @staticmethod
    def mindful_title(topic, number):
        return f'Mindful {topic} {number}'

    groups = ('Letter Groups: {groups}', 'Letters that often come together. Type each group in one go.')
    capitals = (
        ('Capitals: Left Hand', 'Hold the right Shift key with your little finger, and press the letter with your left hand.'),
        ('Capitals: Right Hand', 'Hold the left Shift key with your little finger, and press the letter with your right hand.'),
        ('Capitals: Names and Places', 'Capitals of both hands. Shift is always pressed by the other hand.'),
        ('Capitals: Sentences', 'A capital at the beginning of each sentence and name.'),
    )
    numbers = (
        ('Numbers: 1 to 5', 'The left hand on the number row. Return to the home row after each number.'),
        ('Numbers: 6 to 0', 'The right hand on the number row. Return to the home row after each number.'),
        ('Numbers: Mixed', 'Longer numbers with both hands.'),
        ('Numbers: Sentences', 'Times, prices and years between words.'),
    )

    first = 'Get to know {keys}.'
    patterns = 'Longer patterns with {keys}.'
    known = 'Words with {keys} and the keys you know.'
    whole = 'The whole {row}, now with {keys}.'
    all_of = 'Practice every key of the {row}.'

    @staticmethod
    def finger_title(hand):
        return f'Finger by Finger, {hand} Hand'

    @staticmethod
    def finger_focus(hand):
        return (f'From the little finger to the index finger of your {hand.lower()} hand. '
                'Notice which finger moves, and let the others rest.')

    @staticmethod
    def row_name(topic):
        return topic

    @classmethod
    def row(cls, topic):
        return cls.row_name(topic).lower()


class French(English):
    code = 'fr'
    words = french_texts.WORDS
    rude = (*RUDE, *french_texts.RUDE)
    layout_names = french_texts.LAYOUT_NAMES
    row_focus = french_texts.ROW_FOCUS
    row_texts = french_texts.ROW_TEXTS
    bottom_row_texts = french_texts.BOTTOM_ROW_TEXTS
    practice_texts = french_texts.PRACTICE_TEXTS
    mindful_order = FRENCH_MINDFUL_ORDER
    speed_tests = french_texts.SPEED_TESTS
    accents = french_texts.ACCENTS
    accent_names = {layout: tuple((title, focus) for title, _, focus in lessons) for layout, lessons in accents.items()}

    @staticmethod
    def list_of(keys):
        names = [key.upper() for key in keys]
        return f"{' '.join(names[:-1])} et {names[-1]}" if len(names) > 1 else names[0]

    @staticmethod
    def former_title(topic, part, number):
        row = french_texts.ROW_NAMES[topic]
        if part == 'Complete':
            return f'{row} complète, leçon {number}'
        return f'{row}, {french_texts.PART_NAMES[part]}, leçon {number}'

    steps = ('Premiers pas\u00a0: {keys}', 'Enchaînements\u00a0: {keys}', 'Mots\u00a0: {keys}', "D'autres enchaînements\u00a0: {keys}")
    whole_row = '{row} entière\u00a0: {keys}'
    whole_row_again = '{row} entière\u00a0: révision'

    @staticmethod
    def former_mindful_title(topic, number):
        return f'{french_texts.ROW_NAMES[topic]} en pleine conscience, leçon {number}'

    @staticmethod
    def mindful_title(topic, number):
        return f'{french_texts.ROW_NAMES[topic]} en pleine conscience {number}'

    groups = ('Groupes de lettres\u00a0: {groups}', "Des lettres qui vont souvent ensemble. Tapez chaque groupe d'un seul geste.")
    capitals = (
        ('Majuscules\u00a0: main gauche', "Maintenez la touche Maj de droite avec l'auriculaire, et tapez la lettre de la main gauche."),
        ('Majuscules\u00a0: main droite', "Maintenez la touche Maj de gauche avec l'auriculaire, et tapez la lettre de la main droite."),
        ('Majuscules\u00a0: noms et lieux', "Les majuscules des deux mains. C'est toujours l'autre main qui appuie sur Maj."),
        ('Majuscules\u00a0: phrases', 'Une majuscule au début de chaque phrase et de chaque nom.'),
    )
    numbers = (
        ('Chiffres\u00a0: 1 à 5', 'La main gauche sur la rangée des chiffres. Revenez à la rangée de repos après chaque nombre.'),
        ('Chiffres\u00a0: 6 à 0', 'La main droite sur la rangée des chiffres. Revenez à la rangée de repos après chaque nombre.'),
        ('Chiffres\u00a0: mélange', 'Des nombres plus longs, avec les deux mains.'),
        ('Chiffres\u00a0: phrases', 'Des heures, des prix et des années entre les mots.'),
    )

    first = 'Découvrez {keys}.'
    patterns = 'Des enchaînements plus longs avec {keys}.'
    known = 'Des mots avec {keys} et les touches que vous connaissez.'
    whole = 'Toute la {row}, maintenant avec {keys}.'
    all_of = 'Travaillez toutes les touches de la {row}.'

    @staticmethod
    def finger_title(hand):
        return f'Doigt par doigt, main {french_texts.HANDS[hand]}'

    @staticmethod
    def finger_focus(hand):
        return french_texts.FINGER_FOCUS.format(hand=french_texts.HANDS[hand])

    @staticmethod
    def row_name(topic):
        return french_texts.ROW_NAMES[topic]


TEXTS = {'en': English, 'fr': French}


def extra_titles(language, names=None):
    """The names of the lessons after the rows, in the order to take them. `names` as for layout_lessons."""
    say = TEXTS[names or language]
    return (*(say.groups[0].format(groups=' '.join(groups).upper()) for groups in extra_texts.LETTER_GROUPS[language]),
            *(title for title, _ in say.capitals), *(title for title, *_ in extra_texts.PUNCTUATION[say.code]),
            *(title for title, _ in say.numbers))


def numbers_of(digits, count, random):
    """Numbers of one to four digits, with every digit as often as the others."""
    chosen, bag = [], []
    while len(chosen) < count:
        length = (1, 2, 3, 2, 4)[len(chosen) % 5]
        while len(bag) < length:
            bag += random.sample(digits, len(digits))
        number, rest = ''.join(bag[:length]), bag[length:]
        if any(rude in number for rude in extra_texts.RUDE_NUMBERS):
            bag += random.sample(digits, len(digits))  # the same few could only make the same number again
            random.shuffle(bag)
            continue
        chosen.append(number)
        bag = rest
    return chosen


def layout_lessons(layout, language='en', seed=None, names=None):
    """The lessons of a layout, each with its `former_title` if it had another. A `seed` chooses other words
    for those lessons that have real words. `names` is another language for titles and descriptions only."""
    say, tell = TEXTS[language], TEXTS[names or language]
    all_words, people = list(say.words), list(extra_texts.NAMES[language])
    random = Random(seed or 0)
    if seed is not None:
        random.shuffle(all_words)
        random.shuffle(people)
    lessons = []
    typeable = {}  # the words for each set of known keys, because most lessons share theirs
    known = set()
    rows = LAYOUTS[layout]
    more_keys = MORE_KEYS.get(layout, ('', '', ''))

    def add(title, topic, part, number, keys, difficulty, description, words):
        add_titled(title, topic, part, keys, difficulty, description, words, tell.former_title(topic, part, number))

    def add_titled(title, topic, part, keys, difficulty, description, words, former_title=None):
        lessons.append({
            'title': title,
            'former_title': former_title,
            'topic': topic,
            'subtopic': part,
            'keyboard_type': layout,
            'language': language,
            'description': f'{description} ({tell.layout_names[layout]})',
            'keys': ' '.join(keys),
            'words': ' '.join(words),
            'difficulty': difficulty,
        })

    def find(focus, known, count, skip=()):
        known = frozenset(known)
        if known not in typeable:
            typeable[known] = [word for word in all_words if characters_of(word) <= known]
        return real_words(focus, known, count, skip, typeable[known])

    def patterns(keys, lengths):
        return drills(keys, lengths, say.rude)

    def on_layout(text):  # AZERTY needs Shift for the period
        return text.rstrip('.').replace('.', ';') if '.' not in ''.join(rows) else text

    for topic, row, more in zip(ROWS, rows, more_keys):
        for part in ('Left Side', 'Right Side', 'Middle'):
            keys = [row[position] for position in PARTS[part][1]]
            known |= set(keys)
            key_names = tell.list_of(keys)
            titles = [title.format(keys=' '.join(keys).upper()) for title in tell.steps]
            add(titles[0], topic, part, 1, keys, 'easy', tell.first.format(keys=key_names), patterns(keys, (1, 2, 3)))
            longer = patterns(keys, (4,)) + find(keys, set(keys), 12)
            if len(longer) < 20:
                longer += patterns(keys, (3,))
            add(titles[1], topic, part, 2, keys, 'medium', tell.patterns.format(keys=key_names), longer)
            words = find(keys, known, LESSON_LENGTH)
            description, title = (tell.known, titles[2]) if words else (tell.patterns, titles[3])
            if len(words) < 30:  # some keys, such as J K L ;, make few words
                words += patterns(keys, (3, 2))[:30 - len(words)]
            for key in keys:  # no word fits Q yet when U comes later
                if not any(key in word for word in words):
                    words = words[:-3] + [text for text in patterns(keys, (3,)) if key in text][:3]
            add(title, topic, part, 3, keys, 'hard', description.format(keys=key_names), words)

        # The two keys between the hands have not had a lesson of their own. ^ is no letter: see ACCENTS.
        inner = [key for key in row[4:6] + more if key != '^']
        row = [key for key in row + more if key != '^']
        known |= set(row)
        first = find(inner, known, LESSON_LENGTH // 2)
        first += find(row, known, LESSON_LENGTH - len(first), skip=first)
        second = find(row, known, LESSON_LENGTH, skip=first)
        if len(second) < 30:
            second += find(row, known, 30 - len(second), skip=second)
        if len(first) < 20:  # no vowels, no words
            first = patterns([row[3], *inner, row[6]], (3, 2, 4))[:LESSON_LENGTH]
            second = rolls(''.join(row))
        for words in (first, second):  # such as À in English
            for key in row:
                if not any(key in word for word in words):
                    words += [key * 2, key + row[0] + key]
        row_name = tell.row_name(topic)
        add(tell.whole_row.format(row=row_name, keys=' '.join(inner).upper()), topic, 'Complete', 1, row, 'medium', tell.whole.format(row=tell.row(topic), keys=tell.list_of(inner)), first)
        add(tell.whole_row_again.format(row=row_name), topic, 'Complete', 2, row, 'hard', tell.all_of.format(row=tell.row(topic)), second)

        texts = say.row_texts[layout].get(topic) or [on_layout(text) for text in say.bottom_row_texts]
        for number, (focus, text) in enumerate(zip(tell.row_focus[topic], texts), start=1):
            add_titled(tell.mindful_title(topic, number), topic, MINDFUL, [key for key in row if key in text],
                       'easy', focus, text.split(), tell.former_mindful_title(topic, number))

    letters = known
    for number, ((_, keys, _), (title, focus)) in enumerate(zip(say.accents.get(layout, ()), tell.accent_names.get(layout, ()))):
        known = known | set(keys)
        words = find(keys, letters | set(keys), LESSON_LENGTH)
        if len(words) < 20:  # ù is only in one word
            others = find(sorted(key for key in letters if key.isalpha()), letters, 26)
            words = [word for place, other in enumerate(others) for word in (words[place % len(words)], other)]
        add_titled(title, 'Accents', 'Accents', keys, DIFFICULTIES[min(number, 1)], focus, words)

    titles = iter(extra_titles(language, names))
    used = set()
    for groups in extra_texts.LETTER_GROUPS[language]:
        words = []
        for group in groups:
            fitting = [word for word in all_words if group in word and word != group and word not in used and characters_of(word) <= letters
                       and word.isalpha()][:8]
            words += [group, group, *fitting]
            used |= set(fitting)
        add_titled(next(titles), 'Letter Groups', 'Letter Groups', list(dict.fromkeys(''.join(groups))), 'medium', tell.groups[1], words)

    hands = [[key for row, more in zip(rows, more_keys) for key in row[start:start + 5] + (more if start else '') if key.isascii() and key.isalpha()]
             for start in (0, 5)]
    for hand, (_, focus) in zip(hands, tell.capitals):
        first = hand[:4]  # on the home row, or close to it
        queues = [[name for name in people if name[0].lower() == key] for key in hand]
        capitals = [queue[turn] for turn in range(3) for queue in queues if len(queue) > turn][:LESSON_LENGTH - 8]
        add_titled(next(titles), 'Capital Letters', 'Capital Letters', [key.upper() for key in first], 'medium', focus,
                   [text for key in first for text in (key + key.upper() + key, key.upper() * 2)] + capitals)
    queues = [[name for name in people if name[0].lower() == key][::-1] for hands_keys in zip(*hands) for key in hands_keys]
    add_titled(next(titles), 'Capital Letters', 'Capital Letters', ['all'], 'hard', tell.capitals[2][1],
               [name for queue in queues for name in queue[:2]][:LESSON_LENGTH])
    add_titled(next(titles), 'Capital Letters', SENTENCES, ['all'], 'hard', tell.capitals[3][1],
               extra_texts.CAPITAL_SENTENCES[language].split())
    for (_, signs, _, text), (_, _, focus, _) in zip(extra_texts.PUNCTUATION[language], extra_texts.PUNCTUATION[tell.code]):
        add_titled(next(titles), 'Punctuation', SENTENCES, list(signs), 'medium', focus, text.split())
    for digits, (_, focus) in zip(extra_texts.DIGITS, tell.numbers):
        add_titled(next(titles), 'Numbers', 'Numbers', list(digits), 'medium', focus,
                   [digit * 2 for digit in digits if digit != '8'] + numbers_of(list(digits), 32, random))
    add_titled(next(titles), 'Numbers', 'Numbers', list(''.join(extra_texts.DIGITS)), 'hard', tell.numbers[2][1],
               numbers_of(list(''.join(extra_texts.DIGITS)), LESSON_LENGTH, random))
    add_titled(next(titles), 'Numbers', SENTENCES, ['all'], 'hard', tell.numbers[3][1], extra_texts.NUMBER_SENTENCES[language].split())

    practice = {title: ('all', focus, on_layout(text).split())
                for (title, focus, _), (*_, text) in zip(tell.practice_texts, say.practice_texts)}
    for hand, fingers in FINGERS.items():
        finger_keys = [[row[column] for row in rows for column in columns if row[column] != '^'] for columns in fingers]
        practice[tell.finger_title(hand)] = (
            sum(finger_keys, []), tell.finger_focus(hand),
            [word for keys in finger_keys for word in steady_finger_words(tuple(keys), frozenset(letters), LESSON_LENGTH // 4, language)])
    for title in tell.mindful_order:
        keys, focus, words = practice[title]
        # Without the keys that this language doesn't use, such as É in English
        keys = [keys] if keys == 'all' else [key for key in keys if key in ''.join(words)]
        add_titled(title, 'Mindful Practice', MINDFUL, keys, 'easy', focus, words)
    return lessons


def speed_tests(language, names=None):
    """Those that every layout has. `names` as for layout_lessons."""
    return [{
        'title': title, 'former_title': FORMER_SPEED_TESTS.get(title), 'topic': 'Speed Test', 'subtopic': 'Common Words',
        'keyboard_type': 'all', 'language': language,
        'description': description, 'keys': 'all', 'words': words, 'difficulty': difficulty,
    } for (title, _, description, _), (_, difficulty, _, words) in zip(TEXTS[names or language].speed_tests, TEXTS[language].speed_tests)]


def all_lessons():
    lessons = [lesson for language in LANGUAGES for layout in LAYOUTS for lesson in layout_lessons(layout, language)]
    return lessons + [lesson for language in LANGUAGES for lesson in speed_tests(language)]


@lru_cache
def places_of(layout):
    """Where each lesson of a layout (or 'all', for speed tests) is among those of its kind, by language and title.
    The same place in another language is the same lesson, so that progress counts in both."""
    places = {}
    for language in LANGUAGES:
        counts = Counter()
        for lesson in speed_tests(language) if layout == 'all' else layout_lessons(layout, language):
            kind = layout, lesson['topic'], lesson['subtopic']
            places[language, lesson['title']] = (*kind, counts[kind])
            counts[kind] += 1
    return places


@lru_cache
def names_of(layout, language, names):
    """The title and the description in the language `names`, for the title of each lesson in `language`."""
    def lessons(other):
        return speed_tests(language, other) if layout == 'all' else layout_lessons(layout, language, names=other)
    return {own['title']: (told['title'], told['description']) for own, told in zip(lessons(language), lessons(names))}


def names_in(language, lesson):
    """The title and description of a lesson for a website in `language`. None for the description if the lesson
    has to be asked itself: because it is in that language, or from before those in this file."""
    if lesson.language != language and (lesson.keyboard_type in LAYOUTS or lesson.keyboard_type == 'all'):
        return names_of(lesson.keyboard_type, lesson.language, language).get(lesson.title, (lesson.title, None))
    return lesson.title, None


def same_letters(layout, other):
    """Whether someone who types on one layout knows where all letters are on the other."""
    def letters(code):
        return [[key if key.isascii() and key.isalpha() else '' for key in row] for row in LAYOUTS[code]]
    return layout == other or (other in LAYOUTS and letters(layout) == letters(other))


EXTRA_ORDER = tuple(title for language in LANGUAGES for title in extra_titles(language))


def teaching_order(lesson):
    """Sort key: the order to take lessons in, whatever order they were added to the database."""
    def place(value, known_values):
        return known_values.index(value) if value in known_values else len(known_values)
    accents = tuple(title for title, _, _ in french_texts.ACCENTS.get(lesson.keyboard_type, ()))
    return (lesson.keyboard_type == 'all', place(lesson.topic, TOPICS),
            place(lesson.subtopic, tuple(PARTS)), place(lesson.title, (*MINDFUL_ORDER, *FRENCH_MINDFUL_ORDER, *accents, *EXTRA_ORDER)),
            place(lesson.difficulty, DIFFICULTIES), lesson.title, lesson.id)


def fresh_words(lesson):
    """Other words that follow the same rules, so that nobody learns a lesson by heart. None if there are no others:
    patterns and connected texts stay as they are, and speed tests too, so that they can be compared."""
    if lesson.keyboard_type not in LAYOUTS or lesson.subtopic in (MINDFUL, SENTENCES):
        return None
    others = layout_lessons(lesson.keyboard_type, lesson.language, seed=Random().randrange(1, 10 ** 9))
    return next((other['words'] for other in others if other['title'] == lesson.title), None)


def new_keys(lesson, earlier):
    """The keys of a lesson that none of the `earlier` ones had."""
    known = {key for other in earlier for key in (other.keys or '').split()}
    return [key for key in (lesson.keys or '').split() if key not in known and len(key) == 1]
