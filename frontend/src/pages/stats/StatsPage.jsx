import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import { Link } from 'react-router-dom';
import LatestResults from './LatestResults';
import ViewStats from './ViewStats';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import { layoutName } from '../../components/keyboard/keyboardLayouts';
import PracticeDays from '../../components/stats/PracticeDays';
import SpeedTable from '../../components/stats/SpeedTable';
import { countDays, resultsIn, speedNow } from '../../components/stats/statistics';
import { languagesIn, layoutsIn, viewsOf } from '../../components/stats/views';
import { goalOf } from '../../hooks/goal';
import { getHistory } from '../../hooks/practice';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import ROUTES from '../../Routes';
import { LANGUAGES, languageName, percent, rich, t } from '../../i18n/language';

/** Two speeds in a sentence. `names` are those of the two, and `sentences` say faster, the same and slower. */
const compared = (speed, other, sentences, names) => t(sentences[speed > other ? 0 : speed === other ? 1 : 2], {
  ...names, share: percent(Math.min(99, Math.round((speed / other) * 100))),
});

/** The layout being learned next to the user's own one, or how to compare them. */
const aboutLayouts = (layouts, { user_learning_layout: learning, keyboard_layout: own }) => {
  const [speed, ownSpeed] = [learning, own].map((layout) => speedNow(layouts.find(({ code }) => code === layout)?.results || []));
  if (learning === own || !speed) return null;
  const names = { name: layoutName(learning), ownName: layoutName(own) };
  return ownSpeed
    ? compared(speed, ownSpeed, ['Your {name} is faster than your {ownName}', 'Your {name} is as fast as your {ownName}',
      'Your {name} is at {share} of your {ownName} speed'], names)
    : rich('Do a round of {link} to compare it with your {layout} speed.', { link: <Link to={ROUTES.SWITCH_TRAINING}>{t('Switch Training')}</Link>, layout: names.ownName });
};

/** The same for the two languages. */
const aboutLanguages = ([first, second]) => {
  const other = second?.code || LANGUAGES.map(([code]) => code).find((code) => code !== first.code);
  const names = { language: languageName(first.code, true), other: languageName(other, true) };
  const speeds = [first, second].map((language) => speedNow(language?.results || []));
  return speeds[0] && speeds[1]
    ? compared(...speeds, ['Your {language} is faster than your {other}', 'Your {language} is as fast as your {other}',
      'Your {language} is at {share} of your {other} speed'], names)
    : rich('Type a passage of {link} to compare it with your {other} speed.', {
      link: <Link to={`${ROUTES.STORIES}?language=${other}`}>{t('a story in {other}', names)}</Link>, other: names.other,
    });
};

/** All statistics: first one layout or language, which can be chosen, then everything together. */
const StatsPage = () => {
  const { fetchSettings } = useFetchSettings(false);
  const { data, error, reload } = useLoad(() => Promise.all([getHistory(), fetchSettings()]));
  const [chosen, setChosen] = useState(null);

  if (error) return <LoadError title={t("We couldn't load your stats")} error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const [history, settings] = data;
  if (!history.length) {
    return (
      <div className="lesson-page">
        <h1>{t('Your Stats')}</h1>
        <p>{t('You have no results yet. Finish a lesson to see your speed and accuracy here.')}</p>
        <Link to={ROUTES.LESSON_LIST} className="btn btn-primary">{t('Choose a Lesson')}</Link>
      </div>
    );
  }

  const views = viewsOf(history, settings);
  const view = views.find(({ code }) => code === chosen) || views[0];
  const layouts = layoutsIn(history, settings);
  const languages = languagesIn(history, settings);
  const isAboutLanguages = goalOf(settings) === 'language';
  const results = resultsIn(history);

  return (
    <div className="stats-page">
      <div className="stats-header">
        <h1>{t('Your Stats')}</h1>
        {views.length > 1 && (
          <div className="topics" role="group" aria-label={isAboutLanguages ? t('Language') : t('Layout')}>
            {views.map(({ code, name }) => (
              <Button key={code} active={code === view.code} aria-pressed={code === view.code} className="toggle-button" onClick={() => setChosen(code)}>{name}</Button>
            ))}
          </div>
        )}
      </div>
      <ViewStats key={view.code} view={view} isMain={view === views[0]} settings={settings} />
      <SpeedTable title={t('Speed on Each Layout')} column={t('Layout')} rows={layouts} main={settings.user_learning_layout}>
        {aboutLayouts(layouts, settings)}
      </SpeedTable>
      {(languages.length > 1 || isAboutLanguages) && (
        <SpeedTable title={t('Speed in Each Language')} column={t('Language')} rows={languages} main={languages[0].code}>
          {aboutLanguages(languages)}
        </SpeedTable>
      )}
      <PracticeDays days={countDays(results)} />
      <LatestResults results={results} />
    </div>
  );
};

export default StatsPage;
