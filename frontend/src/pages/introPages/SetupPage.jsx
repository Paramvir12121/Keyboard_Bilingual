// SetupPage.jsx
import React, { useState } from 'react';
import Card from 'react-bootstrap/Card';
import useFetchSettings from '../../hooks/useFetchSettings';
import { useNavigate } from 'react-router-dom';
import baseApi from '../../hooks/baseApi';
import ROUTES from '../../Routes';
import { LAYOUTS } from '../../components/keyboard/keyboardLayouts';

const SetupPage = ({ closeOverlay }) => {
  const navigate = useNavigate();
  const { updateSettings } = useFetchSettings(false);
  const api = baseApi();
  const [learningLayout, setLearningLayout] = useState('');
  const [currentLayout, setCurrentLayout] = useState('');
  const [speedGoal, setSpeedGoal] = useState(60); // Default speed goal

  const handleLearningLayoutSelection = (layoutCode) => {
    setLearningLayout(layoutCode);
  };

  const handleCurrentLayoutSelection = (layoutCode) => {
    setCurrentLayout(layoutCode);
  };

  const handleSpeedGoalChange = (event) => {
    setSpeedGoal(event.target.value);
  };

  const handleSubmit = async () => {
    if (!currentLayout || !learningLayout) {
      alert('Please select both the layout you want to learn and your current keyboard layout.');
      return;
    }

    const newSettings = {
      user_learning_layout: learningLayout,
      keyboard_layout: currentLayout,
      typing_speed_goal: parseInt(speedGoal, 10),
      show_keyboard: true,
    };

    try {
      await updateSettings(newSettings);
    } catch (error) {
      console.error('Error updating settings:', error);
      alert("Your setup wasn't saved. Please try again.");
      return;
    }

    try {
      const { data } = await api.get('/lessons/all');
      const firstLesson = data.lessons.find((lesson) => lesson.keyboard_type === learningLayout);
      if (closeOverlay) closeOverlay();
      if (firstLesson) {
        navigate(ROUTES.LESSON_PAGE(firstLesson.id));
      } else {
        alert('Your setup is saved, but there are no lessons for this layout yet.');
      }
    } catch (error) {
      console.error('Error fetching lessons:', error);
      alert("Your setup is saved, but we couldn't open the first lesson. Please refresh the page.");
    }
  };

  return (
    <div style={{ padding: '20px', textAlign: 'center' }}>
      <h1>Setup Your Keyboard Layouts</h1>

      {/* Step 1: Select Layout to Learn */}
      <h3>Select the Layout You Want to Learn</h3>
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: '20px',
          marginBottom: '20px',
        }}
      >
        {LAYOUTS.map((layout) => (
          <Card
            key={layout.name}
            onClick={() => handleLearningLayoutSelection(layout.code)}
            style={{
              border: learningLayout === layout.code ? '3px solid var(--primary-color)' : '1px solid #ddd',
              padding: '20px',
              width: '200px',
              cursor: 'pointer',
              borderRadius: '8px',
            }}
          >
            <h4>{layout.name}</h4>
            <p>{layout.description}</p>
            {learningLayout === layout.code && <p>Selected</p>}
          </Card>
        ))}
      </div>

      {/* Step 2: Select Current Layout */}
      {learningLayout && (
        <>
          <h3>Select Layout of Keyboard You Are Currently Using</h3>
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: '20px',
              marginBottom: '20px',
            }}
          >
            {LAYOUTS.map((layout) => (
              <Card
                key={layout.name}
                onClick={() => handleCurrentLayoutSelection(layout.code)}
                style={{
                  border: currentLayout === layout.code ? '3px solid var(--primary-color)' : '1px solid #ddd',
                  padding: '20px',
                  width: '200px',
                  cursor: 'pointer',
                  borderRadius: '8px',
                }}
              >
                <h4>{layout.name}</h4>
                {currentLayout === layout.code && <p>Selected</p>}
              </Card>
            ))}
          </div>
        </>
      )}

      {/* Step 3: Enter Typing Speed Goal */}
      {learningLayout && currentLayout && (
        <>
          <h3>Set Your Typing Speed Goal (WPM)</h3>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              marginBottom: '20px',
            }}
          >
            <span>30</span>
            <input
            className="primary-slider"
              type="range"
              min="30"
              max="100"
              value={speedGoal}
              step="5"
              // I want the slider color to be the primary color
              // so I added the following style attribute
              style={{ width: '350px'}}
              onChange={handleSpeedGoalChange}
              
            />
            <span>100</span>
          </div>
          <p>Your goal: {speedGoal} WPM</p>
        </>
      )}

      {/* Submit Button */}
      {learningLayout && currentLayout && (
        <button
          onClick={handleSubmit}
          style={{ padding: '10px 20px', fontSize: '16px' }}
        >
          Start your first lesson
        </button>
      )}
    </div>
  );
};

export default SetupPage;
