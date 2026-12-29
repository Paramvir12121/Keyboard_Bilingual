// Everything the statistics say, calculated from the results of getHistory (oldest first).
import { dateText, t } from '../../i18n/language';

const LATEST = 5; // a speed is the average of this many results: one alone says little
const RECENT_RESULTS = 30; // as for Weak Keys
const DAY = 24 * 60 * 60 * 1000;

export const averageOf = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** The start of the day in the user's time zone, `daysAgo` days before `date`. */
export const dayOf = (date, daysAgo = 0) => new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysAgo).getTime();

/** 'Dec 3', or 'Today'. The year only if it is another one. */
export const dayName = (time, now = new Date()) => {
  const date = new Date(time);
  if (dayOf(date) === dayOf(now)) return t('Today');
  const year = date.getFullYear() === now.getFullYear() ? undefined : 'numeric';
  return dateText(date, { month: 'short', day: 'numeric', year });
};

/**
 * The results on one layout: { speed, accuracy, name, time, errorKeys }, and for a story also
 * { story, chapter, passage }. A round of Switch Training has
 * a speed for two layouts: the one being learned and `own`, that of the user's keyboard.
 */
export const resultsOn = (history, layout, own) => history.flatMap((result) => {
  const time = new Date(result.date).getTime();
  if (result.layout === layout) {
    const { speed, accuracy, name, story, chapter, passage } = result;
    return [{ speed, accuracy, name, time, errorKeys: result.error_keys, story, chapter, passage }];
  }
  if (layout === own && typeof result.old_speed === 'number') {
    return [{ speed: result.old_speed, accuracy: null, name: result.name, time, errorKeys: [] }];
  }
  return [];
});

/** The average of the latest results, or null without any. */
export const speedNow = (results) => (results.length ? Math.round(averageOf(results.slice(-LATEST).map(({ speed }) => speed))) : null);

export const accuracyNow = (results) => {
  const values = results.map(({ accuracy }) => accuracy).filter((value) => typeof value === 'number').slice(-LATEST);
  return values.length ? Math.round(averageOf(values)) : null;
};

export const bestOf = (results) => results.reduce((best, result) => (result.speed > best.speed ? result : best));

/** WPM won in the last four weeks. null if there is nothing before them, or nothing in them. */
export const gainOf = (results, now = new Date()) => {
  const start = now.getTime() - 28 * DAY;
  const before = results.filter(({ time }) => time < start);
  if (!before.length || before.length === results.length) return null;
  return speedNow(results) - speedNow(before);
};

/** How many results there are for each day, by the start of the day. */
export const countDays = (results) => {
  const days = new Map();
  results.forEach(({ time }) => {
    const day = dayOf(new Date(time));
    days.set(day, (days.get(day) || 0) + 1);
  });
  return days;
};

export const daysPracticed = (days, length, now = new Date()) =>
  Array.from({ length }, (_, daysAgo) => dayOf(now, daysAgo)).filter((day) => days.has(day)).length;

/** The key missed most often lately, or ''. Results hold entries such as 'a:3', and ',:1' for the comma. */
export const mostMissedKey = (results) => {
  const counts = {};
  results.slice(-RECENT_RESULTS).flatMap(({ errorKeys }) => errorKeys).forEach((entry) => {
    const key = entry[0].toLowerCase();
    counts[key] = (counts[key] || 0) + Number(entry.slice(2));
  });
  const [key, count] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || [];
  if (!count) return '';
  return key === ' ' ? t('Space') : key.toUpperCase();
};

/** The average at each result, to draw through them. */
export const averages = (results) => results.map((_, i) => averageOf(results.slice(Math.max(0, i + 1 - LATEST), i + 1).map(({ speed }) => speed)));
