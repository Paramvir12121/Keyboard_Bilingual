import ROUTES from '../../Routes';

/** The pages in the header, and in the account menu where the header is too narrow. */
export const PAGES = [
  { to: ROUTES.LESSON_LIST, name: 'Lessons', also: ['/lesson/', '/speedtest'] },
  { to: ROUTES.SWITCH_TRAINING, name: 'Switch Training' },
  { to: ROUTES.WEAK_KEYS, name: 'Weak Keys' },
  { to: ROUTES.STORIES, name: 'Stories', also: ['/stories/'] },
  { to: ROUTES.PUZZLES, name: 'Puzzles' },
  { to: ROUTES.STATS, name: 'Stats' },
];

/** 'page' if this is the page itself, true if it belongs to it (a lesson to Lessons), for aria-current. */
export const currentOf = ({ to, also = [] }, pathname) =>
  pathname === to ? 'page' : also.some((start) => pathname.startsWith(start)) || undefined;
