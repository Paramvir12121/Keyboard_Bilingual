// Dashboard.jsx
import { Link, Navigate } from 'react-router-dom';
import MorePractice from './components/MorePractice';
import NextUp from './components/NextUp';
import StatsSummary from './components/StatsSummary';
import { nextUp } from './nextUp';
import LessonLists from '../lessons/LessonLists';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import { getLessons } from '../../hooks/getLessons';
import { getHistory, getStoryPlaces } from '../../hooks/practice';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import ROUTES from '../../Routes';
import { goalOf } from '../../hooks/goal';
import { t } from '../../i18n/language';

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
      <NextUp activities={nextUp({ lessonData, storyPlaces, history, settings: userSettingsData })}>
        {/* For newcomers who only wanted to look around, and for those who changed something in Settings */}
        {!userSettingsData.goal && !lessonData.has_results && !isPlaced && <Link to={ROUTES.SETUP_PAGE} className="btn btn-secondary">{t('Choose My Goal')}</Link>}
        {needsStart && <Link to={`${ROUTES.SETUP_PAGE}?test`} className="btn btn-secondary">{t('Take the Speed Test')}</Link>}
        {(userSettingsData.goal || lessonData.has_results) && userSettingsData.goal !== 'speed' && !isPlaced && !lessonData.completed_lessons.length && (
          <Link to={`${ROUTES.SETUP_PAGE}?test`} className="btn btn-secondary">{t('Take the Placement Test')}</Link>
        )}
      </NextUp>
      <StatsSummary history={history} settings={userSettingsData} />
      <MorePractice storyPlaces={storyPlaces} goal={goal} />
      <LessonLists lessonData={lessonData} />
    </div>
  );
};

export default Dashboard;
