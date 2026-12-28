"""The lessons for every layout, worked out from where its keys are.

Lessons only use keys that have been taught: a lesson's own keys, plus those of the lessons
before it. setup_database.py writes them to the database.
"""
import re
from itertools import permutations

from mindful_texts import BOTTOM_ROW_TEXTS, PRACTICE_TEXTS, ROW_FOCUS, ROW_TEXTS

# The ten typing keys of the home, top and bottom row, from left to right.
# The frontend has the same layouts in frontend/src/components/keyboard/keyboardLayouts.js.
LAYOUTS = {
    'qwerty': ('asdfghjkl;', 'qwertyuiop', 'zxcvbnm,./'),
    'colemak': ('arstdhneio', 'qwfpgjluy;', 'zxcvbkm,./'),
    'colemakdh': ('arstgmneio', 'qwfpbjluy;', 'xcdvzkh,./'),
    'dvorak': ('aoeuidhtns', "',.pyfgcrl", ';qjkxbmwvz'),
    'workman': ('ashtgyneoi', 'qdrwbjfup;', 'zxmcvkl,./'),
}
LAYOUT_NAMES = {
    'qwerty': 'QWERTY', 'colemak': 'Colemak', 'colemakdh': 'Colemak DH',
    'dvorak': 'Dvorak', 'workman': 'Workman',
}

ROWS = ('Home Row', 'Top Row', 'Bottom Row')
TOPICS = (*ROWS, 'Mindful Practice')
# Which of the ten keys each part of a row teaches
PARTS = {
    'Left Side': ('Left Four Keys', (0, 1, 2, 3)),
    'Right Side': ('Right Four Keys', (6, 7, 8, 9)),
    'Middle': ('Middle Four Keys', (2, 3, 6, 7)),
    'Complete': (None, tuple(range(10))),
}
# The subtopic of calm, connected texts. The website doesn't shuffle the words of these lessons.
MINDFUL = 'Mindful'
# Which columns of keys the fingers of each hand press, from the little finger to the index finger
FINGERS = {
    'Left': ((0,), (1,), (2,), (3, 4)),
    'Right': ((9,), (8,), (7,), (6, 5)),
}
PRACTICE_TITLES = tuple(title for title, _, _ in PRACTICE_TEXTS)
# The order within Mindful Practice: posture first, then each hand, then attention
MINDFUL_ORDER = (*PRACTICE_TITLES[:3], *(f'Finger by Finger, {hand} Hand' for hand in FINGERS), *PRACTICE_TITLES[3:])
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
    ('Speed Test - Common Words (Beginner)', 'easy',
     'Test your typing speed on the most common words in English. Suitable for beginners.',
     'the of and to a in that is was he for it with as his on be at by i '
     'this had not are but from or have an they'),
    ('Speed Test - Common Words (Intermediate)', 'medium',
     'Test your typing speed on slightly more advanced common words in English.',
     'which you were her we there can all their has been when who will more '
     'if no out so said what up its about into than them these then some'),
    ('Speed Test - Common Words (Advanced)', 'hard',
     'Test your typing speed on longer common words in English.',
     'would like him just over most even find people through between another because '
     'different important children without together example several question however '
     'thought against something country sentence mountain language distance'),
]


def drills(keys, lengths):
    """Patterns such as 'as', 'asa' and 'asdf' that use nothing but the given keys."""
    patterns = {
        1: [key * 3 for key in keys] + [key * 2 for key in keys],
        2: [''.join(pair) for pair in permutations(keys, 2)],
        3: [a + b + a for a, b in permutations(keys, 2)],
        4: [''.join(four) for four in permutations(keys, 4)],
    }
    return [text for length in lengths for text in patterns[length]
            if not any(rude in text for rude in RUDE)]


def words_with(key, known):
    """Real words that contain `key` and otherwise only use keys from `known`."""
    typeable = [word for word in WORDS if set(word) <= known]
    if key.isalpha() or key == "'":
        return [word for word in typeable if key in word]
    longer = [word for word in typeable if len(word) > 2]
    if key == '/':
        return [f'{first}/{second}' for first, second in zip(longer, longer[1:])]
    return [word + key for word in longer]


def real_words(focus, known, count, skip=()):
    """Up to `count` words that give every key in `focus` an equal turn."""
    queues = [[word for word in words_with(key, known) if word not in skip] for key in focus]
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


def finger_words(keys, known, count):
    """Up to `count` words that keep the finger of these keys busy, with every key in turn."""
    def share(word):
        return sum(character in keys for character in word) / len(word)
    queues = [sorted((word for word in words_with(key, known) if len(word) > 2), key=share, reverse=True)
              for key in keys]
    chosen, used = [], set()
    while any(queues) and len(chosen) < count:
        for queue in queues:
            # 'pop', 'pop;' and 'pop/pip' count as the same word
            while queue and used & set(re.findall("[a-z']+", queue[0])):
                queue.pop(0)
            if queue and len(chosen) < count:
                chosen.append(queue.pop(0))
                used |= set(re.findall("[a-z']+", chosen[-1]))
    return chosen


def and_list(keys):
    names = [key.upper() for key in keys]
    return f"{' '.join(names[:-1])} and {names[-1]}"


def layout_lessons(layout):
    lessons = []
    known = set()

    def add(topic, part, number, keys, difficulty, description, words):
        name = PARTS[part][0]
        add_titled(f'{topic} {name} Lesson {number}' if name else f'Complete {topic} Lesson {number}',
                   topic, part, keys, difficulty, description, words)

    def add_titled(title, topic, part, keys, difficulty, description, words):
        lessons.append({
            'title': title,
            'topic': topic,
            'subtopic': part,
            'keyboard_type': layout,
            'description': f'{description} ({LAYOUT_NAMES[layout]})',
            'keys': ' '.join(keys),
            'words': ' '.join(words),
            'difficulty': difficulty,
        })

    for topic, row in zip(ROWS, LAYOUTS[layout]):
        for part in ('Left Side', 'Right Side', 'Middle'):
            keys = [row[position] for position in PARTS[part][1]]
            known |= set(keys)
            add(topic, part, 1, keys, 'easy', f'Get to know {and_list(keys)}.', drills(keys, (1, 2, 3)))
            add(topic, part, 2, keys, 'medium', f'Longer patterns with {and_list(keys)}.',
                drills(keys, (4,)) + real_words(keys, set(keys), 12))
            words = real_words(keys, known, LESSON_LENGTH)
            if len(words) < 30:  # some keys, such as J K L ;, make few words
                words += drills(keys, (3, 2))[:30 - len(words)]
            for key in keys:  # no word fits Q yet when U comes later
                if not any(key in word for word in words):
                    words = words[:-3] + [text for text in drills(keys, (3,)) if key in text][:3]
            add(topic, part, 3, keys, 'hard', f'Words with {and_list(keys)} and the keys you know.', words)

        known |= set(row)
        # The two keys between the hands have not had a lesson of their own
        first = real_words(row[4:6], known, LESSON_LENGTH // 2)
        first += real_words(row, known, LESSON_LENGTH - len(first), skip=first)
        add(topic, 'Complete', 1, row, 'medium',
            f'The whole {topic.lower()}, now with {row[4].upper()} and {row[5].upper()}.', first)
        second = real_words(row, known, LESSON_LENGTH, skip=first)
        if len(second) < 30:
            second += real_words(row, known, 30 - len(second), skip=second)
        add(topic, 'Complete', 2, row, 'hard', f'Practice every key of the {topic.lower()}.', second)

        texts = ROW_TEXTS[layout].get(topic, BOTTOM_ROW_TEXTS)
        for number, (focus, text) in enumerate(zip(ROW_FOCUS[topic], texts), start=1):
            add_titled(f'Mindful {topic} Lesson {number}', topic, MINDFUL, [key for key in row if key in text],
                       'easy', focus, text.split())

    practice = {title: ('all', focus, text.split()) for title, focus, text in PRACTICE_TEXTS}
    for hand, fingers in FINGERS.items():
        finger_keys = [[row[column] for row in LAYOUTS[layout] for column in columns] for columns in fingers]
        practice[f'Finger by Finger, {hand} Hand'] = (
            sum(finger_keys, []),
            f'From the little finger to the index finger of your {hand.lower()} hand. '
            'Notice which finger moves, and let the others rest.',
            [word for keys in finger_keys for word in finger_words(keys, known, LESSON_LENGTH // 4)])
    for title in MINDFUL_ORDER:
        keys, focus, words = practice[title]
        add_titled(title, 'Mindful Practice', MINDFUL, [keys] if keys == 'all' else keys, 'easy', focus, words)
    return lessons


def all_lessons():
    lessons = [lesson for layout in LAYOUTS for lesson in layout_lessons(layout)]
    for title, difficulty, description, words in SPEED_TESTS:
        lessons.append({
            'title': title, 'topic': 'Speed Test', 'subtopic': 'Common Words', 'keyboard_type': 'all',
            'description': description, 'keys': 'all', 'words': words, 'difficulty': difficulty,
        })
    return lessons


def teaching_order(lesson):
    """Sort key: the order to take lessons in, whatever order they were added to the database."""
    def place(value, known_values):
        return known_values.index(value) if value in known_values else len(known_values)
    return (lesson.keyboard_type == 'all', place(lesson.topic, TOPICS),
            place(lesson.subtopic, tuple(PARTS)), place(lesson.title, MINDFUL_ORDER),
            place(lesson.difficulty, DIFFICULTIES), lesson.title, lesson.id)
