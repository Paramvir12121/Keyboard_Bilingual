// Dashboard.jsx
import React, { useEffect, useRef, useState } from 'react';
import Graphs from './components/Graphs';
import LessonLists from '../lessons/LessonLists';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import { getLessons } from '../../hooks/getLessons';
import { getUserLesonData } from '../../hooks/getUserStats';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import FirstLoginModal from './components/FirstLoginModal';
import { prefersReducedMotion } from '../../utils/motion';

const Dashboard = () => {
  const { fetchSettings } = useFetchSettings(false);
  const { data, error, reload } = useLoad(() => Promise.all([fetchSettings(), getUserLesonData(), getLessons()]));
  const [showFirstLoginModal, setShowFirstLoginModal] = useState(false);
  const [showSetupModal, setShowSetupModal] = useState(false);
  const lessonListRef = useRef(null);
  const [userSettingsData, userTypingData, lessonData] = data || [];

  useEffect(() => {
    if (userTypingData?.length === 0) setShowFirstLoginModal(true);
  }, [userTypingData]);

  if (error) return <LoadError title="We couldn't load your dashboard" error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  return (
    <div>
      <Graphs
        lessonData={lessonData}
        userTypingData={userTypingData}
        userSettingsData={userSettingsData}
        onStartSetup={() => setShowSetupModal(true)}
        onStartTyping={() => lessonListRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' })}
      />
      <div ref={lessonListRef}>
        <LessonLists lessonData={lessonData} userTypingData={userTypingData} />
      </div>

      {/* FirstLoginMessage Modal */}
      <FirstLoginModal layout={userSettingsData.user_learning_layout} showFirstLoginModal={showFirstLoginModal} setShowFirstLoginModal={setShowFirstLoginModal} showSetupModal={showSetupModal} setShowSetupModal={setShowSetupModal} />
    </div>
  );
};

export default Dashboard;
