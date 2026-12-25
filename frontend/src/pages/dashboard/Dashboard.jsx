// Dashboard.jsx
import React, { useEffect, useRef, useState } from 'react';
import Graphs from './components/Graphs';
import LessonLists from '../lessons/LessonLists';
import Loading from '../../components/common/Loading';
import { getUserLesonData } from '../../hooks/getUserStats';
import useFetchSettings from '../../hooks/useFetchSettings';
import FirstLoginModal from './components/FirstLoginModal';
import { prefersReducedMotion } from '../../utils/motion';



const Dashboard = () => {
  const [userTypingData, setUserTypingData] = useState(null);
  const { settings: userSettingsData, error, fetchSettings } = useFetchSettings(false);
  const [showFirstLoginModal, setShowFirstLoginModal] = useState(false);
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);
  const lessonListRef = useRef(null);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Try to fetch settings as an auth check
        await fetchSettings();
        setAuthChecked(true);
      } catch (error) {
        // A 401 sends the user to the login page (see App.jsx); anything else is shown below
        console.error('Could not load the dashboard:', error);
      }
    };
    
    checkAuth();
  }, []);


  useEffect(() => {
    if (!authChecked) return;
    
    const fetchTypingData = async () => {
      setLoading(true);
      try {
        const data = await getUserLesonData();
        setUserTypingData(data);
        
        if (!data || data.length === 0) {
          setShowFirstLoginModal(true);
        }
      } catch (error) {
        console.error('Error fetching typing data:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchTypingData();
  }, [authChecked]);

  if (error) {
    return <div className="alert alert-danger m-4" role="alert">We couldn't load your dashboard. Please refresh the page.</div>;
  }



  if (loading || !authChecked || !userSettingsData) {
    return <Loading />;
  }


  return (
    <div>
      <Graphs
        userTypingData={userTypingData}
        userSettingsData={userSettingsData}
        onStartSetup={() => setShowSetupModal(true)}
        onStartTyping={() => lessonListRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' })}
      />
      <div className="lesson-list-div" ref={lessonListRef}>
        <LessonLists userTypingData={userTypingData} />
      </div>

      {/* FirstLoginMessage Modal */}
      <FirstLoginModal showFirstLoginModal={showFirstLoginModal} setShowFirstLoginModal={setShowFirstLoginModal} showSetupModal={showSetupModal} setShowSetupModal={setShowSetupModal} />
    </div>
  );
};

export default Dashboard;
