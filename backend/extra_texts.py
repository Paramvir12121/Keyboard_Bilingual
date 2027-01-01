"""What the lessons after the three rows type: groups of letters, capitals, punctuation and numbers.

lesson_data.py makes the lessons. The signs are those that every layout has. The sentences may have accents
in French: without a key for them, the website takes the letter.
"""

DIGITS = ('12345', '67890')  # of each hand

LETTER_GROUPS = {
    'en': (('th', 'he', 'in', 'er'), ('an', 'on', 're', 'nd'), ('ing', 'tion', 'ea', 'ou'), ('ch', 'sh', 'wh', 'qu')),
    'fr': (('ou', 'on', 'an', 'en'), ('ai', 'oi', 'au', 'eau'), ('qu', 'ch', 'tr', 'gn'), ('ent', 'tion', 'eur', 'ment')),
}

# Without accents, so that every layout can type them
NAMES = {
    'en': """
Anna Adam Africa Asia Ben Berlin Boston Brazil Clara Cairo Canada Chicago David Dublin Denmark Delhi Emma Egypt
Europe Eric Fiona Finland France Florida Grace Ghana Greece Geneva Hugo Hanoi Helen Havana Iris India Ireland Italy
Julia Japan Jamaica James Karl Kenya Kyoto Kate Lisa London Lima Lagos Maria Madrid Mexico Mumbai Nina Norway Nepal
Nairobi Oscar Oslo Oman Olivia Paul Paris Peru Poland Quebec Qatar Quinn Quito Rosa Rome Robert Rwanda Sarah Spain
Sydney Sweden Thomas Tokyo Turkey Texas Uganda Ursula Utah Uruguay Vera Vienna Vietnam Victor William Wales Warsaw
Wendy Xavier Xenia Yara Yemen York Yusuf Zoe Zurich Zambia Zagreb
""".split(),
    'fr': """
Alice Adam Alger Afrique Bruno Berlin Belgique Brest Clara Canada Caen Cannes David Dakar Dijon Danemark Emma Europe
Espagne Eric Fanny France Finlande Florence Gaspard Gabon Grenoble Gand Hugo Hanoi Hollande Henri Iris Italie Inde
Irlande Julie Japon Jules Jeanne Karim Kenya Kyoto Karine Louise Lyon Lille Londres Marie Maroc Marseille Madrid Nina
Nantes Nice Namur Oscar Oslo Ottawa Olivia Paul Paris Portugal Pologne Quentin Qatar Quimper Quito Rose Rome Rouen
Rennes Simon Strasbourg Suisse Sydney Thomas Tunis Toulouse Togo Ursule Uruguay Ulysse Utrecht Victor Venise Vienne
Vietnam William Wallonie Wendy Washington Xavier Xenia Yann Yves Yonne Yasmine Zurich Zagreb Zambie Zadig
""".split(),
}

CAPITAL_SENTENCES = {
    'en': 'Emma lives in Oslo. Her friend Hugo lives in Rome. In June they meet in Paris. On Monday they take a train to '
          'Vienna. Paul and Maria wait at the station. Then they all visit the old town.',
    'fr': 'Emma habite Lyon. Son ami Hugo habite Rome. Ils se voient en juin. Lundi, ils prennent le train pour Vienne. '
          'Paul et Marie attendent sur le quai. Puis ils visitent tous la vieille ville.',
}

# Title, signs, what to do, text
PUNCTUATION = {
    'en': (
        ('Periods and Commas', '.,', 'Press the sign right after the word, then Space.',
         'We need bread, milk, eggs and tea. Anna buys the bread, Paul brings the milk. It rains, so they take the bus. '
         'At home, they cook, eat and talk. Later, the rain stops. The street is dry, and the evening is quiet.'),
        ('Question and Exclamation Marks', '?!', 'Both need Shift on most layouts.',
         'Are you ready? Yes, I am! Where is my coat? It is behind the door! Did you see the moon last night? What a view! '
         'Who wants some cake? We all do! Can you help me with this box? Of course!'),
        ('Apostrophes and Hyphens', "'-", 'Small signs inside words. Keep your rhythm.',
         "I don't know what's in the box. It's Anna's, and she isn't here. We'll ask when she's back. That's a well-known "
         "shop, and it's open. They've made a ten-minute film. Let's watch it, I'm sure you'll like it."),
        ('Quotation Marks, Colons and Parentheses', '":()', 'Signs that come in pairs, and the colon before them.',
         'Paul said: "I will be late." Anna asked: "How late?" He wrote a list: bread, cheese (a small one) and apples. '
         '"Is that all?" she asked. The shop (next to the bank) has one rule: "Be kind."'),
    ),
    'fr': (
        ('Points et virgules', '.,', "Tapez le signe juste après le mot, puis Espace.",
         'Il faut du pain, du lait et du sel. Anna prend le pain, Paul apporte le lait. Il pleut, alors ils prennent le '
         'bus. Chez eux, ils cuisinent, mangent et parlent. Plus tard, le soleil revient. La rue est vide, et le soir est '
         'calme.'),
        ("Points d'interrogation et d'exclamation", '?!', 'Selon la disposition, ces signes demandent Maj.',
         'Tu viens avec nous? Oui, avec plaisir! Où est mon manteau? Il est sur la chaise! Qui veut du chocolat? Moi! Tu '
         'as vu la lune hier soir? Quelle belle nuit! On part demain? Oui, à midi!'),
        ("Apostrophes et traits d'union", "'-", 'De petits signes au milieu des mots. Gardez votre rythme.',
         "J'ai vu l'ami d'Anna au parc. Il n'est pas d'ici, mais il aime l'endroit. Qu'est-ce qu'il fait? C'est peut-être "
         "un musicien. Y a-t-il un train ce soir? Dis-moi l'heure, s'il te plaît. Aujourd'hui, il n'y en a qu'un."),
        ('Guillemets, deux-points et parenthèses', '":()', 'Des signes qui vont par deux, et les deux-points.',
         'Paul dit: "Je serai en retard." Anna demande: "De combien?" Il note une liste: du pain, du fromage (un petit) et '
         'des pommes. "C\'est tout?" demande-t-elle. Le magasin (devant la banque) a une seule règle: "Soyez gentils."'),
    ),
}

NUMBER_SENTENCES = {
    'en': 'The train leaves at 9:45 from track 3. It has 12 cars and 680 seats. Anna pays 27 dollars for 2 tickets. The '
          'trip takes 5 hours and 10 minutes. In 2019, the station was 100 years old. Flat 8 is at 76 Mill Road.',
    'fr': 'Le train part à 9 h 45, voie 3. Il a 12 voitures et 680 places. Anna paie 27 euros pour 2 billets. Le voyage '
          'dure 5 heures et 10 minutes. En 2019, la gare avait 100 ans. Paul habite au 76, rue du Moulin.',
}

# Numbers that nobody should have to type
RUDE_NUMBERS = ('69', '88', '666', '1488')
