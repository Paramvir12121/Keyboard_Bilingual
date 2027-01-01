// What the speed test of the setup has to type: ordinary sentences, in another order each time. All of
// them together take more than a minute for anyone.
import { shuffled } from '../../components/typing/typingSession';

const TEXTS = {
  en: [
    'We walked along the river until it was dark, and then we took the last bus back to town.',
    'She put the kettle on, opened the window and listened to the birds in the garden.',
    'The shop on the corner sells fresh bread, good cheese and very cheap umbrellas.',
    'My brother wants to fix the old boat before summer, but he still needs a few parts.',
    'It rained all morning, so the children stayed inside and built a castle out of boxes.',
    'When the train stopped between two stations, everyone looked up from their books.',
    'You can leave your coat on the chair and join us in the kitchen, dinner is almost ready.',
    'Nobody knew the way, yet we found the village just before the market closed.',
    'The teacher asked a simple question, and for a moment the whole class was quiet.',
    'He writes a short letter to his aunt every month and keeps a copy of each one.',
  ],
  fr: [
    "Nous avons marché le long de la rivière jusqu'au soir, puis nous avons pris le dernier bus.",
    'Elle a mis de l\'eau à chauffer, ouvert la fenêtre et écouté les oiseaux du jardin.',
    'La boutique du coin vend du pain frais, de bons fromages et des parapluies pas chers.',
    "Mon frère veut réparer le vieux bateau avant l'été, mais il lui manque encore des pièces.",
    'Il a plu toute la matinée, alors les enfants ont construit un château avec des cartons.',
    "Quand le train s'est arrêté entre deux gares, tout le monde a levé les yeux de son livre.",
    'Tu peux laisser ton manteau sur la chaise et nous rejoindre, le repas est presque prêt.',
    'Personne ne connaissait la route, mais nous avons trouvé le village avant la nuit.',
    'Le professeur a posé une question simple, et toute la classe est restée silencieuse.',
    'Il écrit chaque mois une courte lettre à sa tante et garde une copie de chacune.',
  ],
};

export const startText = (language) => shuffled(TEXTS[language] || TEXTS.en).join(' ');
