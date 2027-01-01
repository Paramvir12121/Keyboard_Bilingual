"""The French words and texts for the lessons. lesson_data.py makes lessons from them.

Lessons of a row only use the keys that were taught by then, so their texts have no accents, and every
layout needs its own (see mindful_texts.py, which has the English ones). Accents have a topic of their own.
"""

WORDS = """
le de un et la les des en du une que est pour qui dans a par plus pas au sur ne se ce il sont avec ou son
si mais tout nous sa fait on bien ces leur sans peut deux comme ses elle ont cette lui je tu te me mon ton
ma ta mes tes nos vos notre votre moi toi eux ils elles aux dont donc quand cela rien autre autres aussi
encore toujours jamais souvent parfois ici puis alors ainsi avant depuis pendant entre vers chez sous contre
faire dire aller voir venir avoir vouloir pouvoir savoir falloir devoir prendre trouver donner parler mettre
passer regarder aimer croire demander rester entendre penser arriver attendre sortir vivre partir revenir
porter tomber suivre tenir perdre rendre sembler ouvrir jouer marcher lire courir rire finir choisir chanter
danser manger boire dormir dessiner apprendre comprendre travailler compter laisser poser tourner monter
descendre rentrer entrer garder montrer chercher traverser continuer commencer changer ranger partager
nager voyager bouger corriger servir sentir offrir remplir grandir construire conduire produire cuire
homme femme enfant enfants fille fils garçon ami amie amis gens monde vie jour jours nuit soir matin midi
heure minute seconde semaine mois an ans temps moment instant hier demain lundi mardi mercredi jeudi
vendredi samedi dimanche janvier mars avril mai juin juillet septembre octobre novembre automne hiver
printemps saison soleil lune ciel nuage nuages pluie neige vent orage brume air eau feu terre mer lac ruisseau
plage sable vague montagne colline plaine champ bois arbre arbres branche feuille fleur fleurs herbe racine
rose tulipe jardin parc route chemin sentier rue pont place ville village quartier maison toit mur porte
salon cuisine chambre bureau couloir balcon escalier table chaise lit lampe livre livres page papier stylo
crayon mot mots lettre lettres phrase histoire conte roman texte cahier carte dessin image photo couleur
rouge bleu bleue vert verte jaune noir noire blanc blanche gris grise brun orange violet clair sombre
grand grande petit petite long longue court large haut bas gros mince rond plat doux douce dur chaud chaude
froid froide frais sec propre neuf nouveau vieux jeune beau belle bon bonne mauvais juste vrai faux facile
simple rapide lent lourd calme tranquille joyeux content triste gentil sage fort faible riche pauvre
plein vide ouvert libre premier dernier second seul seule ensemble chaque plusieurs quelque beaucoup assez
trop peu moins autant presque surtout vraiment doucement lentement vite loin partout dehors dedans
trois quatre cinq six sept huit neuf dix onze douze treize quinze seize vingt trente quarante cent mille
main mains doigt doigts bras jambe pied pieds dos cou nez bouche dent dents visage yeux oreille cheveux
corps voix sang peau genou ventre front souffle sourire regard geste silence bruit son musique chanson
piano guitare violon tambour danse film sport ballon jeu jeux match but course victoire
pain beurre lait fromage soupe viande poisson riz sucre sel poivre huile salade tomate carotte pomme
poire orange citron cerise fraise banane raisin noix chocolat biscuit tarte confiture miel jus
tasse verre assiette couteau cuillère bol plat four repas faim soif
chien chat cheval vache mouton cochon lapin souris oiseau poule canard loup renard ours lion tigre singe
serpent tortue grenouille papillon abeille fourmi mouche baleine dauphin requin hibou corbeau merle
voiture train avion bateau bus camion moto tram gare port billet voyage valise retour vacances
travail classe professeur question exercice exemple nombre chiffre calcul science langue mode
argent prix marché magasin vendeur client cadeau journal nouvelle machine clavier touche touches doute
robe jupe chemise pantalon veste manteau chapeau gant gants chaussure sac poche bouton laine coton cuir
pierre fer or bois verre plastique carton ligne point cercle carré forme taille poids
idée raison but choix chance espoir envie joie amour peur calme repos courage force effort soin
besoin façon sorte partie reste suite fin milieu bord fond coin centre nord sud est ouest gauche droite
wagon web wok taxi kiwi koala kayak kiosque judo jazz zoo gaz onze douze zone bronze horizon bazar pizza
yoga yaourt crayon rayon moyen voyelle pays paysage cygne style type rythme stylo hymne
exact examen exister expliquer exposer texte luxe mixte boxe index axe taxe relax
quai quiz coq cinq quatre qualité quand quel quelle quoi quitter question piquer moquer
habit habiter herbe heureux hibou histoire homme honneur huile huit humain humeur
las sas gag gala salsa saga hall flash glas alfa dada haka
rat rats rare rares art arts tarte tartes terre terres reste restes serre serres
dent tard tarde dire rides droite trois soie soir noir noire nid nids ronde sonde onde
tresse tristes sorties sortie sentier dentiste orties raison raisons saisons station attention tension
gestes gens mage image magie mangent matins semaines mines manie marin marine garage gamin graine
geste gain gains gant signe signes singe singes saison songe songes neige oie oies noisette noisettes sieste
assis assise tasse tasses nuit tante tout toute toutes toit toits dune dunes danse danses aide aides
sens usine un une uni unis unie ruse russe ciment recette crime crier carte car merci sucre cuir cuire
insecte minute ministre musicien assurance certain certaine sincère actrice arc arcs mur murs
laine lune malle dollar levier vol voler volet valise vallon violon vélo
pose poser pot pots porte pore soupe sport propos pouls poupe opposer
type tape taper pire pur trou truc prix trier outre poutre quitte
été école élève étude étoile épaule énergie équipe étage écrire écouter étudier éviter éclair éléphant
bébé café thé blé clé clés pré prés côté beauté santé bonté liberté qualité vérité unité société année
journée soirée matinée entrée dictée idée musée lycée poupée fusée fumée allée arrivée durée armée
préféré préparer répéter réussir répondre réponse régler récolte région désert désir détail début décider
décembre février général numéro opéra cinéma caméra différent médecin mémoire métier mélange méthode
père mère frère après très près dès chère fière lumière rivière manière matière première dernière
crème chèvre fièvre lèvre règle siècle pièce problème système modèle poème légère bière prière cuisinière
élève collège sorcière bibliothèque sirène baleinière misère
être même fête tête bête forêt fenêtre rêve rêver prêt prête arrêt arrêter tempête crêpe chêne vêtement
extrême intérêt conquête pêche pêcher mêler ancêtre enquête quête
à là voilà déjà delà holà
ça français française garçon leçon leçons façade façon reçu reçue déçu aperçu glaçon maçon balançoire
commerçant remplaçant provençal soupçon tronçon hameçon
âge âme âne pâte pâtes château gâteau bâton bâtir tâche lâcher mâcher râteau pâle pâtisserie théâtre câble
île boîte maître maîtresse naître connaître dîner fraîche fraîcheur chaîne plaît gîte huître aîné
hôtel hôpital côte côté dôme drôle fantôme icône rôle rôti tôt bientôt plutôt aussitôt contrôle diplôme
trône nôtre vôtre pôle clôture
août goût goûter sûr sûre mûr mûre brûler flûte croûte dégoût voûte coûter piqûre
noël canoë maïs naïf naïve égoïste héroïque mosaïque ouïe inouï stoïque coïncider faïence glaïeul caïman
où
c'est l'eau l'air l'ami l'heure l'histoire l'automne d'accord d'abord j'ai j'aime n'est qu'il qu'elle s'il
aujourd'hui aujourd'hui l'autre l'arbre d'eau d'une d'un l'on t'es n'a l'an s'ouvre s'assoit c'était
""".split()
WORDS = list(dict.fromkeys(WORDS))  # without repeats, in the same order

# Letter patterns that must never appear in a drill
RUDE = ('con', 'cul', 'bit', 'put', 'pd', 'zob', 'zizi', 'caca', 'pipi', 'chi', 'kkk')

LAYOUT_NAMES = {
    'qwerty': 'QWERTY', 'colemak': 'Colemak', 'colemakdh': 'Colemak DH', 'dvorak': 'Dvorak', 'workman': 'Workman',
    'azerty': 'AZERTY', 'bepo': 'BÉPO', 'canada': 'français du Canada', 'canadamulti': 'canadien multilingue',
}
ROW_NAMES = {'Home Row': 'Rangée de repos', 'Top Row': 'Rangée du haut', 'Bottom Row': 'Rangée du bas'}
PART_NAMES = {
    'Left Side': 'quatre touches de gauche', 'Right Side': 'quatre touches de droite', 'Middle': 'quatre touches du milieu',
}
HANDS = {'Left': 'gauche', 'Right': 'droite'}
FINGER_FOCUS = ("De l'auriculaire à l'index de la main {hand}. Remarquez quel doigt bouge, et laissez les autres au repos.")

SPEED_TESTS = [
    ('Mots courants\u00a0: débutant', 'easy',
     'Mesurez votre vitesse sur les mots les plus courants du français. Idéal pour débuter.',
     'le de un et la les des en du une que est pour qui dans ce il au sur se '
     'pas plus par je avec tout faire son mettre autre on mais nous comme ou si leur'),
    ('Mots courants\u00a0: intermédiaire', 'medium',
     'Mesurez votre vitesse sur des mots courants un peu plus longs.',
     'aussi bien voir temps même homme jour très prendre donner petit vouloir année monde '
     'dire notre deux premier après nouveau grand entre trouver passer heure venir parler encore toujours chose'),
    ('Mots courants\u00a0: avancé', 'hard',
     'Mesurez votre vitesse sur des mots courants plus longs, avec leurs accents.',
     'pendant plusieurs différent important comprendre travailler regarder problème question '
     'quelque histoire ensemble connaître musique lumière montagne écouter bibliothèque lentement '
     'réponse beaucoup dernière chercher demander quatre semaine'),
]

ROW_FOCUS = {
    'Home Row': (
        'Relâchez les épaules, puis tapez lentement. Sentez chaque doigt revenir à sa touche.',
        "Regardez l'écran, pas vos mains. Gardez le même rythme calme du premier au dernier mot.",
    ),
    'Top Row': (
        'Un seul doigt monte à la fois. Les autres restent détendus sur la rangée de repos.',
        'Lisez quelques mots en avance, puis tapez-les à un rythme régulier.',
    ),
    'Bottom Row': (
        'Repliez un seul doigt à la fois et gardez les poignets immobiles.',
        'Si vous ratez une touche, respirez une fois, trouvez la bonne et continuez.',
    ),
}

_QWERTY_ROWS = {
    'Home Row': (  # A is the only vowel
        'la salsa; sa salsa; la saga; sa saga; la salsa a sa saga; la saga a sa salsa; ah la la; la salsa; '
        'la saga; sa salsa; sa saga; ah la la',
        'la fada a sa salsa; la fada a sa saga; dada; alfa; saga; salsa; gala; la la la; glas; sas; flash; '
        'hall; la fada a la salsa; ha ha ha',
    ),
    'Top Row': (
        'il est tard; la pluie tape sur le toit; elle glisse sur les tuiles; la rue est sage; tu es assis sur le '
        'sol et tu regardes le jour partir; tout est si joli',
        'garde les pieds au sol; pose tes doigts; tape la lettre qui suit; puis respire; si tu rates pause; '
        'regarde la lettre et repars; il faut du repos et du plaisir',
    ),
}

ROW_TEXTS = {
    'qwerty': _QWERTY_ROWS,
    'canada': _QWERTY_ROWS,
    'canadamulti': _QWERTY_ROWS,
    'azerty': {
        'Home Row': (  # no vowels
            'qsdf jklm qsdf jklm qs ml sd lk df kj fg hj qsd mlk sdf lkj dfg jhg qsdf mlkj fdsq jklm gh gh qs ml df jk',
            'q m s l d k f j g h fg jh ds kl sq lm qsd jkl sdf klm dfg hjk fds lkj dsq mlk gfd hjk qsdfg mlkjh',
        ),
        'Top Row': (
            'le jour se retire la rue est sage il pleut la pluie tape sur le toit elle glisse sur les tuiles tu es '
            'assis sous la lampe et tu regardes la pluie',
            'pose tes pieds au sol assieds toi droit mais reste souple respire et tape la lettre qui suit si tu te '
            'trompes respire et repars il faut du temps et toi tu as tout le temps',
        ),
    },
    'colemak': {
        'Home Row': (
            'on est assis dehors et on attend on entend trois oies et on reste sans rien dire on se tient droit on '
            'se sent serein on ne doit rien on ne tarde en rien on est assis et on attend',
            'tiens ton dos droit et sans tension dans tes reins rien ne se tend tes dents se desserrent on a raison '
            'de rester serein on attend on sent on entend',
        ),
        'Top Row': (
            'le jardin dort; la pluie tape sur le toit; un oiseau se pose sur le fil; il fait frais; le jour part; la '
            'nuit est longue et tranquille; on reste assis sans parler',
            'pose tes pieds sur le sol; laisse tes poignets flotter; tape la lettre qui suit; puis la suite; si un '
            'doigt glisse attends un peu; regarde la lettre; puis reprends; rien ne presse',
        ),
    },
    'colemakdh': {
        'Home Row': (
            'mon matin est gris et mon ami est en mer moi en montagne on range ses gants on reste sans montre on rit '
            'on mange on a nos gestes',
            'mes mains restent sages mes gestes sont minimes en moi rien ne tire en moi rien ne serre mes mains sont '
            'ainsi et ainsi on tisse sa semaine',
        ),
        'Top Row': (
            'la pluie tombe sur les toits; un loup rentre au bois; la nuit est longue et tranquille; une petite lampe '
            'brille; on est assis autour; la soupe fume; tout est bien',
            'reste bien assis sur le sol; laisse tes bras libres; tape une lettre; puis tape la suite; si tu te trompes '
            'souffle un peu; lis la lettre; puis repars; il ne faut pas se presser',
        ),
    },
    'dvorak': {
        'Home Row': (
            'on est assis dans une hutte tout se tait on entend une onde on sent un instant on tient une tasse et son '
            'anse on attend ainsi toute une nuit',
            'tiens ton dos sans tension sens tes dents sens ton attention entends tous tes sons et tais toi un instant '
            'on est sans attente tout est dit',
        ),
        'Top Row': (
            "la pluie tape sur le toit. un chien dort sur le tapis, la tasse est chaude, et la soupe cuit. dehors, tout "
            "se tait. on reste assis, et l'horloge fait son petit son. il fait froid, et c'est tant pis.",
            "pose tes pieds sur le sol. laisse tes doigts flotter. tape la lettre, puis l'autre. si un doigt glisse, "
            "respire et reprends. il n'y a pas d'urgence. la suite attend, et toi aussi, tu as le droit d'attendre.",
        ),
    },
    'workman': {
        'Home Row': (
            'on est assis et on songe on a ses noisettes on a son anis nos oies nagent on se tait on est ainsi et on '
            'est sain',
            'sois assis sans tension sens ses gestes et ses soins on tient on teste on tisse ainsi on gagne en '
            'attention sans agitation',
        ),
        'Top Row': (
            'dehors une brise passe; on est assis sous un arbre; un oiseau a fini son nid; sa nuit sera bonne; tout est '
            'beau; on boit un peu; on respire; et on attend son repas',
            'pose tes pieds; tiens ton dos droit; repose tes poignets; tape puis respire; si un doigt rate attends un '
            'peu; puis reprends; on apprend sans stress; personne ne te presse',
        ),
    },
    'bepo': {
        'Home Row': (
            'une amie est assise sur un muret, une tasse en main, ici, ça sent une mer immense, un instant, rien ne '
            'crie, rien ne ment, ça me suit, et ça me sert',
            'mets tes mains ici, sens tes mains, sens ça, si ça te tire, cesse un instant, rien ne te tient, remets tes '
            'mains, et cesse ainsi, sans crainte, sans rien',
        ),
        'Top Row': (
            'le soleil se lève sur la vallée, une rivière descend de la colline, un merle se pose sur un poteau, la '
            'rosée brille, le vent est tiède, on se promène en silence, et le monde se réveille avec nous',
            'pose tes pieds au sol, détends tes épaules, laisse tes mains se poser, tape une lettre, puis la suivante, '
            'si tu te trompes, respire et reprends, une erreur est une leçon, et le calme revient vite',
        ),
    },
}

BOTTOM_ROW_TEXTS = (
    'une brise passe sur le lac noir. six canards bruns glissent entre les joncs, et un renard vient boire. rien ne '
    'presse ici. les nuages laissent la place aux premiers rayons, et un air de jazz sort du vieux kiosque.',
    'prends une tasse et laisse ton portable dans une autre salle. regarde la vapeur monter. tiens la tasse chaude '
    'avec les deux mains, bois doucement, et cherche le parfum exact de la boisson. un bon livre, un coussin, et '
    'juste assez de temps.',
)

# Title, what to pay attention to, text
PRACTICE_TEXTS = (
    ('Suivre sa respiration', 'Inspirez en lisant, expirez en tapant. Rien ne presse.',
     'inspire en lisant une ligne, et expire en la tapant. il n\'y a rien à gagner ici. sens l\'air entrer, sens l\'air '
     'sortir, et laisse le mot suivant attendre que tu sois prêt. quand ton esprit part ailleurs, remarque-le, souris, '
     'et reviens à ce mot.'),
    ('Relâcher les épaules', 'Vérifiez votre posture, des pieds jusqu\'à la mâchoire, pendant que vous tapez.',
     'assieds-toi au fond de la chaise et laisse-la te porter. pose les deux pieds à plat sur le sol. laisse tes '
     'épaules descendre loin des oreilles, et tes coudes tomber près du corps. desserre la mâchoire. maintenant, '
     'regarde l\'écran, pas tes mains, et commence par une touche facile.'),
    ('Taper légèrement', 'Appuyez juste assez sur chaque touche, et laissez les autres doigts détendus.',
     'une touche ne demande qu\'un geste léger. appuie, sens-la céder, et laisse-la remonter. il est inutile de frapper '
     'fort. les doigts qui ne travaillent pas restent souples. si tes mains se crispent, lève-les, secoue-les, puis '
     'repose-les sur la rangée de repos.'),
    ('Un mot à la fois', 'Gardez votre attention sur le mot que vous tapez, pas sur la fin de la leçon.',
     'regarde un mot, et seulement ce mot. la ligne suivante peut attendre, et la précédente est terminée. un long '
     'texte n\'est qu\'un petit mot, puis un autre. si tu te surprends à courir vers la fin, ralentis, respire, et '
     'donne à ce mot le temps qu\'il lui faut.'),
    ('Quand on rate une touche', 'Remarquez ce que vous faites après une erreur, et tapez la touche suivante avec calme.',
     'tu rateras une touche de temps en temps, et cela fait partie de l\'apprentissage. ne te presse pas pour rattraper '
     'l\'erreur. arrête-toi, respire, et trouve la bonne touche avec le bon doigt. appuie lentement, pour que ta main '
     's\'en souvienne. puis continue, aussi calme qu\'avant.'),
    ('Un peu chaque jour', 'Terminez dans le calme, et regardez le chemin parcouru.',
     'une habitude grandit comme un arbre, un peu chaque jour. dix minutes tranquilles suffisent pour aujourd\'hui. '
     'certains jours tout ira vite, d\'autres tout sera lent, et les deux comptent. sois patient, sois curieux, et '
     'regarde parfois en arrière pour voir le chemin parcouru.'),
)

# For the layouts that have accents: title, keys, what to do. `real_words` finds the words.
_TREMA = ('Tréma', 'ëï', 'Tapez d\'abord le tréma, puis la lettre.')
_CIRCUMFLEX = (
    ('Accent circonflexe, leçon 1', 'êâ', 'Tapez d\'abord l\'accent circonflexe, puis la lettre.'),
    ('Accent circonflexe, leçon 2', 'êâîôû', 'L\'accent circonflexe sur les cinq voyelles.'),
)
ACCENTS = {
    'azerty': (
        ('Accents directs, leçon 1', 'éè', 'Une seule touche pour É et pour È, sur la rangée des chiffres.'),
        ('Accents directs, leçon 2', 'éèçà', 'Les quatre accents de la rangée des chiffres.'),
        ('La touche ù', 'ù', 'Cette touche ne sert qu\'à un seul mot, mais il est courant.'),
        *_CIRCUMFLEX, _TREMA,
        ('Tous les accents', 'éèêàçùâîôûëï', 'Tous les accents, dans de vrais mots.'),
    ),
    'canada': (
        ('L\'accent aigu', 'é', 'Une seule touche pour É, sur la rangée du bas.'),
        ('Accent grave, leçon 1', 'èà', 'Tapez d\'abord l\'accent grave, puis la lettre.'),
        ('La cédille', 'ç', 'Tapez d\'abord la cédille, puis la lettre C.'),
        *_CIRCUMFLEX, _TREMA,
        ('Tous les accents', 'éèêàçùâîôûëï', 'Tous les accents, dans de vrais mots.'),
    ),
    'canadamulti': (
        ('Accents directs, leçon 1', 'éè', 'Une seule touche pour É et pour È.'),
        ('Accents directs, leçon 2', 'éèçà', 'É, È, Ç et À ont chacun leur touche.'),
        ('La touche ù', 'ù', 'Cette touche ne sert qu\'à un seul mot, mais il est courant.'),
        *_CIRCUMFLEX, _TREMA,
        ('Tous les accents', 'éèêàçùâîôûëï', 'Tous les accents, dans de vrais mots.'),
    ),
    'bepo': (
        ('Accents directs, leçon 1', 'éè', 'Une seule touche pour É et pour È, sur la rangée du haut.'),
        ('Accents directs, leçon 2', 'éèàçê', 'Les cinq accents qui ont leur propre touche.'),
        ('Accent circonflexe', 'âîôû', 'Tapez d\'abord l\'accent circonflexe, puis la lettre.'),
        ('Tous les accents', 'éèêàçâîôû', 'Tous les accents, dans de vrais mots.'),
    ),
}

# The same lessons for someone whose website is in English: title, what to do
_DIAERESIS = ('Diaeresis', 'Type the two dots first, then the letter.')
_CIRCUMFLEX_IN_ENGLISH = (
    ('Circumflex, Lesson 1', 'Type the circumflex first, then the letter.'),
    ('Circumflex, Lesson 2', 'The circumflex on all five vowels.'),
)
_U_GRAVE = ('The Ù Key', 'This key is only for a single word, but a common one.')
_ALL_ACCENTS = ('All Accents', 'Every accent, in real words.')
ACCENTS_IN_ENGLISH = {
    'azerty': (
        ('Accents with One Key, Lesson 1', 'A single key each for É and È, on the number row.'),
        ('Accents with One Key, Lesson 2', 'The four accents on the number row.'),
        _U_GRAVE, *_CIRCUMFLEX_IN_ENGLISH, _DIAERESIS, _ALL_ACCENTS,
    ),
    'canada': (
        ('The Acute Accent', 'A single key for É, on the bottom row.'),
        ('Grave Accent, Lesson 1', 'Type the grave accent first, then the letter.'),
        ('The Cedilla', 'Type the cedilla first, then the letter C.'),
        *_CIRCUMFLEX_IN_ENGLISH, _DIAERESIS, _ALL_ACCENTS,
    ),
    'canadamulti': (
        ('Accents with One Key, Lesson 1', 'A single key each for É and È.'),
        ('Accents with One Key, Lesson 2', 'É, È, Ç and À each have their own key.'),
        _U_GRAVE, *_CIRCUMFLEX_IN_ENGLISH, _DIAERESIS, _ALL_ACCENTS,
    ),
    'bepo': (
        ('Accents with One Key, Lesson 1', 'A single key each for É and È, on the top row.'),
        ('Accents with One Key, Lesson 2', 'The five accents that have their own key.'),
        ('Circumflex', 'Type the circumflex first, then the letter.'),
        _ALL_ACCENTS,
    ),
}
