// Dashboard.jsx
import { useEffect, useState } from 'react';
import Button from 'react-bootstrap/Button';
import MorePractice from './components/MorePractice';
import NextLesson from './components/NextLesson';
import ProgressSummary from './components/ProgressSummary';
import LessonLists from '../lessons/LessonLists';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import { getLessons } from '../../hooks/getLessons';
import { getHistory, getStoryPlaces } from '../../hooks/practice';
import { getUserLesonData } from '../../hooks/getUserStats';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import FirstLoginModal from './components/FirstLoginModal';

const Dashboard = () => {
  const { fetchSettings } = useFetchSettings(false);
  const { data, error, reload } = useLoad(() => Promise.all([fetchSettings(), getUserLesonData(), getLessons(),
    // The dashboard is still useful without these
    getStoryPlaces().catch(() => []), getHistory().catch(() => [])]));
  const [showFirstLoginModal, setShowFirstLoginModal] = useState(false);
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [userSettingsData, userTypingData, lessonData, storyPlaces, history] = data || [];

  useEffect(() => {
    if (userTypingData?.length === 0) setShowFirstLoginModal(true);
  }, [userTypingData]);

  if (error) return <LoadError title="We couldn't load your dashboard" error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  return (
    <div>
      <h1 className="visually-hidden">Dashboard</h1>
      <NextLesson lessonData={lessonData}>
        {/* For newcomers who closed the welcome dialog */}
        {!userTypingData.length && (
          <Button variant="secondary" onClick={() => setShowSetupModal(true)}>Set Up My Lessons</Button>
        )}
      </NextLesson>
      <MorePractice storyPlaces={storyPlaces} />
      <ProgressSummary history={history} settings={userSettingsData} />
      <LessonLists lessonData={lessonData} userTypingData={userTypingData} />

      {/* FirstLoginMessage Modal */}
      <FirstLoginModal layout={userSettingsData.user_learning_layout} showFirstLoginModal={showFirstLoginModal} setShowFirstLoginModal={setShowFirstLoginModal} showSetupModal={showSetupModal} setShowSetupModal={setShowSetupModal} />
    </div>
  );
};

export default Dashboard;
