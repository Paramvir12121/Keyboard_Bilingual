"""Connected texts to type slowly and with attention. lesson_data.py makes lessons from them.

The website shuffles the words of other lessons, but keeps these in order.

A text may only use keys that were taught by then, so the first rows need their own text for
every layout. Everything is in lower case, because Shift isn't taught, and without apostrophes,
which are only among the taught keys of Dvorak. The tests check the keys.
"""

# What to pay attention to in the two lessons at the end of each row
ROW_FOCUS = {
    'Home Row': (
        'Let your shoulders drop, then type slowly. Feel every finger come back to its own key.',
        'Look at the screen, not at your hands. Keep the same calm pace from the first word to the last.',
    ),
    'Top Row': (
        'Reach up with one finger while the others stay relaxed on the home row.',
        'Read a few words ahead, then type them at an even pace.',
    ),
    'Bottom Row': (
        'Curl one finger down at a time and keep your wrists still.',
        'If you miss a key, take one breath, find the right key and go on.',
    ),
}

ROW_TEXTS = {
    'qwerty': {
        'Home Row': (
            'a glass; a flask; a salad; a lad asks a lass; a lass asks a lad; dad has a glass; '
            'dad adds half a salad; all had a salad; all shall ask dad; a glad lad; a glad lass; a glad dad',
            'half a glass; half a flask; half a salad; a hall; a gala; all had a gala; a lass had a sash; '
            'a lad had a flag; all shall add a flag; dad shall ask; a glad hall; a glad gala; half a saga',
        ),
        'Top Row': (
            'the lake is quiet; the light is soft; we sit at the edge for a little while; the water '
            'ripples out to us; the trees are tall at the far side; a ripe pear falls; we just hear it; '
            'the day goes as it likes',
            'if you hurry you will tire; so let your shoulders drop; let your wrists rest; look at the '
            'letter; type it; let it go; all the rest will wait; if you slip just stop; the right key is '
            'still there',
        ),
    },
    'colemak': {
        'Home Row': (
            'i sit near the shore and rest i hear the tide as it nears the stones and then i hear it '
            'retire to the sea there is no need to stand and no need to start i rest here',
            'one hand rests and then the other hand rests i attend to the air as it enters i tend to the '
            'earth and it is here in the sand and the stones and the roots as i stand on it',
        ),
        'Top Row': (
            'the garden is quiet; the wind is light; the sun sets late; we sit outside for an hour; two '
            'jays sing in the old pear tree; the day folds up its gold; we stay until the stars turn up',
            'let your shoulders drop; let your wrists float; type the letter that is there; then type the '
            'one after it; if a finger slips just stop for an instant; find the right letter; then go on; '
            'there is no need to hurry',
        ),
    },
    'colemakdh': {
        'Home Row': (
            'it is morning a mist rises near a stone inn a stream is singing some moss is green on its '
            'stones i am sitting in no strain as time goes on',
            'one moment at a time i sense some strain in an arm so i rest it i sense some irritation so i '
            'rest it too it goes as it rose soon a mist is gone soon morning is near again',
        ),
        'Top Row': (
            'rain is falling on our little town; it runs from roofs to gutters to a pool; no one is out; '
            'a lamp glows in a bistro; we sit by it; we sip mint tea; our moment is quiet; tomorrow is '
            'not yet born',
            'if you run you may trip; if you stroll you see more; let your arms feel loose; let your jaw '
            'rest; type one letter at a time; a slip is not a failing; it is a sign to slow a little; '
            'just begin again',
        ),
    },
    'dvorak': {
        'Home Row': (
            'i sit in the sun and attend to the sounds outside the tide has no haste it heads in and then '
            'it heads out i do not need to do it in haste i do not need to stand',
            'this hand is at ease and that hand is at ease i see dust in the sun and it is on the stones '
            'and on the dunes outside it is as it is and that suits us',
        ),
        'Top Row': (
            'the air is fresh tonight. the city is far off, and the lights are out. i hear a train, far to '
            'the north, and then it is gone. a light frost is on the field. i sit on the porch, and i let '
            'the hour go.',
            "let your shoulders drop. let your fingers curl. find a letter, touch it, and let it go. if "
            "you slip, that's all right. don't rush. the right letter is still there. go on, one after "
            "the other, until it is easy.",
        ),
    },
    'workman': {
        'Home Row': (
            'i sit on a stone at night the sea is soothing nothing shines yet the stones hint at its tone '
            'i stay as i sing a tiny song to the night it is easy',
            'the tea is hot so i set it on the stone i see its heat go into the night it has honey in it i '
            'taste it i taste the honey this one thing is it so i say yes to it',
        ),
        'Top Row': (
            'the rain has stopped; the garden is quiet; a robin hops on the bridge; the wind drops; two '
            'bees hunt for food; the roses nod; the day is broad and wide; i stand there for a bit and '
            'just breathe',
            'put both feet on the ground; sit upright but not rigid; rest your wrists; type the word you '
            'see; if it is wrong stop and breathe out; find the right one; then go on; good habits are '
            'not born in a day',
        ),
    },
    'azerty': {
        'Home Row': (  # no vowels
            'qsdf jklm qsdf jklm qs ml sd lk df kj fg hj qsd mlk sdf lkj dfg jhg qsdf mlkj fdsq jklm gh gh qs ml df jk',
            'q m s l d k f j g h fg jh ds kl sq lm qsd jkl sdf klm dfg hjk fds lkj dsq mlk gfd hjk qsdfg mlkjh',
        ),
        'Top Row': (
            'quiet today the light is soft it is late i sit at the side of a path the trees are tall a ripe pear '
            'falls at last the day goes as it likes',
            'let your shoulders drop let your arms rest type a letter let it go type the letter that is after it if '
            'you slip just stop a little look for the right key it is still there',
        ),
    },
    'bepo': {
        'Home Row': (
            'a mist rises, a stream runs, trees murmur, i sit near it, autumn is nice, it rains, it ceases, a cat '
            'eats, a cat rests, i sit a minute',
            'i sense a tense arm, i rest it, i miss a term, i see it, i return, i am certain, a minute is mine, i '
            'rest, i start, i rest',
        ),
        'Top Row': (
            'a wind moves over a pond, reeds bend and rise, a blue bird lands on a stone, clouds pile up, it rains a '
            'little, drops draw circles on water, i sit under a tree and wait until it is over',
            'sit down, put two soles down, let arms be loose, press one letter, release it, press one more, a slip '
            'is no disaster, pause, see it, and press it anew',
        ),
    },
}

# After the bottom row, all letters are known on every layout
BOTTOM_ROW_TEXTS = (
    'a calm breeze moves across the black lake. six brown ducks drift by the reeds, and a fox comes down '
    'to drink. nothing here is in a hurry. the clouds make room for the moon, and a jazz tune drifts from '
    'a quiet cabin.',
    'make a cup of tea and leave your phone in the next room. watch the steam curl above the cup. hold the '
    'warm mug with both hands, take a small sip, and notice the taste. a lazy afternoon, a quiet book, and '
    'just enough time.',
)

# Title, what to pay attention to, text
PRACTICE_TEXTS = (
    ('Follow Your Breath', 'Breathe in as you read and out as you type. There is no rush.',
     'breathe in as you read a line, and breathe out as you type it. there is nothing to win here. feel the '
     'air move in, feel the air move out, and let the next word wait until you are ready. when your mind '
     'drifts to other things, notice it, smile, and come back to this word.'),
    ('Drop Your Shoulders', 'Check how you sit, from your feet up to your jaw, while you type.',
     'sit back so that the chair holds you. put both feet flat on the floor. let your shoulders drop away '
     'from your ears, and let your elbows hang close to your sides. relax your jaw. now look at the screen, '
     'not at your hands, and begin with one easy key.'),
    ('Type Lightly', 'Press each key only as hard as it needs, and let the other fingers stay loose.',
     'a key needs only a light touch. press it, feel it give, and let it rise again. you do not have to hit '
     'it hard. let the fingers that are not working stay loose. when your hands feel tight, lift them, shake '
     'them out, and lay them back on the home row.'),
    ('One Word at a Time', 'Keep your attention on the word you are typing, not on the end of the lesson.',
     'look at one word, and only at that word. the next line can wait, and the last one is done. a long text '
     'is just one small word, and then one more. if you catch yourself racing to the end, slow down, take a '
     'breath, and give this word the time it needs.'),
    ('When You Miss a Key', 'Notice what you do after a mistake, and make the next key a calm one.',
     'you will miss a key now and then, and that is part of learning. do not rush to make up for it. stop, '
     'breathe, and find the right key with the right finger. press it slowly, so that your hand can remember '
     'the way. then go on, as calm as you were before.'),
    ('A Little Every Day', 'Finish calmly, and notice how far you have come.',
     'a habit grows the way a tree does, a little every day. ten quiet minutes are enough for today. some '
     'days will feel quick and some will feel slow, and both of them count. be patient, be curious, and look '
     'back once in a while to see how far you have come.'),
)
