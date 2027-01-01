// Dashboard.jsx
import { Link, Navigate } from 'react-router-dom';
import MorePractice from './components/MorePractice';
import NextLesson from './components/NextLesson';
import StatsSummary from './components/StatsSummary';
import LessonLists from '../lessons/LessonLists';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import { getLessons } from '../../hooks/getLessons';
import { getHistory, getStoryPlaces } from '../../hooks/practice';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import ROUTES from '../../Routes';
import { missedKeys, accuracyNow, resultsOn, speedNow } from '../../components/stats/statistics';
import { goalOf, nextPractice } from '../../hooks/goal';
import { listOf, t } from '../../i18n/language';

/** What helps most to type faster on a layout that the user knows. undefined if that is the next lesson. */
const practiceFor = ({ user_learning_layout: layout }, history) => {
  const results = resultsOn(history || [], layout);
  if (!results.length) return undefined;
  const missed = missedKeys(results).filter((key) => key !== t('Space'));
  return {
    weak: {
      title: t('Weak Keys: {keys}', { keys: listOf(missed.slice(0, 3)) }),
      description: t('You missed these most. Practice them in real words.'),
      action: t('Practice These Keys'),
      path: ROUTES.WEAK_KEYS,
    },
    tests: {
      title: t('Speed Tests'),
      description: t('You missed few keys, so you can work on your speed.'),
      action: t('Choose a Speed Test'),
      path: ROUTES.SPEED_TEST,
    },
  }[nextPractice({ speed: speedNow(results), accuracy: accuracyNow(results), missed })];
};

const Dashboard = () => {
  const { fetchSettings } = useFetchSettings(false);
  const { data, error, reload } = useLoad(() => Promise.all([fetchSettings(), getLessons(),
    // The dashboard is still useful without these
    getStoryPlaces().catch(() => []), getHistory().catch(() => null)]));
  const [userSettingsData, lessonData, storyPlaces, history] = data || [];

  if (error) return <LoadError title={t("We couldn't load your dashboard")} error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  // The first login: the setup with the placement test comes first. Taken or skipped, it isn't '' anymore
  if (userSettingsData.placement === '' && !lessonData.has_results) return <Navigate to={ROUTES.SETUP_PAGE} replace />;

  const goal = goalOf(userSettingsData);
  const needsStart = userSettingsData.goal === 'speed' && history && !history.some(({ kind }) => kind === 'start');
  const isPlaced = userSettingsData.placement?.startsWith(`${userSettingsData.user_learning_layout}:`);
  return (
    <div>
      <h1 className="visually-hidden">{t('Dashboard')}</h1>
      <NextLesson lessonData={lessonData} instead={userSettingsData.goal === 'speed' ? practiceFor(userSettingsData, history) : undefined}>
        {/* For newcomers who only wanted to look around, and for those who changed something in Settings */}
        {!userSettingsData.goal && !lessonData.has_results && !isPlaced && <Link to={ROUTES.SETUP_PAGE} className="btn btn-secondary">{t('Choose My Goal')}</Link>}
        {needsStart && <Link to={`${ROUTES.SETUP_PAGE}?test`} className="btn btn-secondary">{t('Take the Speed Test')}</Link>}
        {(userSettingsData.goal || lessonData.has_results) && userSettingsData.goal !== 'speed' && !isPlaced && !lessonData.completed_lessons.length && (
          <Link to={`${ROUTES.SETUP_PAGE}?test`} className="btn btn-secondary">{t('Take the Placement Test')}</Link>
        )}
      </NextLesson>
      <MorePractice storyPlaces={storyPlaces} goal={goal} />
      <StatsSummary history={history} settings={userSettingsData} />
      <LessonLists lessonData={lessonData} />
    </div>
  );
};

export default Dashboard;
