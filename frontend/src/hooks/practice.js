import baseApi from './baseApi';
import { savedLater } from './unsaved';

const get = async (path, config) => (await baseApi().get(path, config)).data;

/** All results on all layouts, oldest first. components/stats/statistics.js makes sense of them. */
export const getHistory = () => get('/practice/history');

export const getPracticeWords = () => get('/practice/words');
/** Those missed most, or the ones in `keys`. */
export const getWeakKeys = (keys) => get('/practice/weak-keys', { params: { keys } });
export const getPracticeResults = (kind) => get('/practice/results', { params: { kind } });
/** This and saveStoryPlace are for useSave. */
export const savePracticeResult = (result) => savedLater('post', '/practice/results', result);

/** Where the user stopped in each story, the latest first. */
export const getStoryPlaces = () => get('/practice/stories');
export const saveStoryPlace = (story, place) => savedLater('put', `/practice/stories/${story}`, place);

/** The best result for each passage of a chapter that has one. */
export const getPassageScores = (story, chapter) => get(`/practice/stories/${story}`, { params: { chapter } });

/** What the server stores about something typed. */
export const resultOf = (stats, layout) => ({
  layout,
  score: Math.min(400, Math.round(stats.wpm)), // the server refuses more, and a story would lose its place
  accuracy: Math.round(stats.accuracy),
  error_keys: stats.errorKeys,
});
