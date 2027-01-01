// Dashboard.jsx
import { Link, Navigate } from 'react-router-dom';
import MorePractice from './components/MorePractice';
import NextLesson from './components/NextLesson';
import Stats from './components/Stats';
import LessonLists from '../lessons/LessonLists';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import { getLessons } from '../../hooks/getLessons';
import { getHistory, getStoryPlaces } from '../../hooks/practice';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import ROUTES from '../../Routes';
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

  const isPlaced = userSettingsData.placement?.startsWith(`${userSettingsData.user_learning_layout}:`);
  return (
    <div>
      <h1 className="visually-hidden">{t('Dashboard')}</h1>
      <NextLesson lessonData={lessonData}>
        {/* For newcomers who skipped the setup, and for those who chose another layout in Settings */}
        {!lessonData.has_results && !isPlaced && <Link to={ROUTES.SETUP_PAGE} className="btn btn-secondary">{t('Set Up My Lessons')}</Link>}
        {lessonData.has_results && !isPlaced && !lessonData.completed_lessons.length && (
          <Link to={`${ROUTES.SETUP_PAGE}?test`} className="btn btn-secondary">{t('Take the Placement Test')}</Link>
        )}
      </NextLesson>
      <MorePractice storyPlaces={storyPlaces} />
      <Stats history={history} settings={userSettingsData} />
      <LessonLists lessonData={lessonData} />
    </div>
  );
};

export default Dashboard;
