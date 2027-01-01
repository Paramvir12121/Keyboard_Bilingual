// What the stats can be about, one at a time.
import { layoutName } from '../keyboard/keyboardLayouts';
import { historyIn, resultsIn, resultsOn } from './statistics';
import { goalOf, typingLanguage } from '../../hooks/goal';
import { LANGUAGES, languageName, t } from '../../i18n/language';

/** Every layout with results: { code, name, results }, those of the user first. */
export const layoutsIn = (history, { user_learning_layout: learning, keyboard_layout: own }) =>
  [...new Set([learning, own, ...history.map(({ layout }) => layout)])]
    .map((code) => ({ code, name: layoutName(code), results: resultsOn(history, code, own) }))
    .filter(({ results }) => results.length);

/** Every language with results, as above, the one the user types in first. */
export const languagesIn = (history, settings) => {
  const typing = typingLanguage(settings);
  return [typing, ...LANGUAGES.map(([code]) => code).filter((code) => code !== typing)]
    .map((code) => ({ code, name: languageName(code), results: resultsIn(historyIn(code, history, settings.language)) }))
    .filter(({ results }) => results.length);
};

/**
 * The languages for those who want to type in another one, and the layouts for everybody else. The first one is what
 * the user learns, which the goals are about, even without results. `layout` is the one that all results are on.
 */
export const viewsOf = (history, settings) => {
  const { user_learning_layout: learning } = settings;
  if (goalOf(settings) === 'language') {
    const typing = typingLanguage(settings);
    // The one they learn only counts on the layout they learn it on
    const results = resultsIn(historyIn(typing, history, settings.language).filter(({ layout }) => layout === learning));
    const empty = t('You have no results in {language} yet. Finish a lesson to see them here.', { language: languageName(typing, true) });
    return [
      { code: typing, name: languageName(typing), results, layout: learning, empty },
      ...languagesIn(history, settings).filter(({ code }) => code !== typing),
    ];
  }
  const layouts = layoutsIn(history, settings).map((view) => ({ ...view, layout: view.code }));
  if (layouts[0]?.code === learning) return layouts;
  const name = layoutName(learning);
  const empty = t('You have no results on {layout} yet. Finish a lesson to see them here.', { layout: name });
  return [{ code: learning, name, results: [], layout: learning, empty }, ...layouts];
};
