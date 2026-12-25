import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import baseApi from '../../hooks/baseApi';
import useFetchSettings from '../../hooks/useFetchSettings';
import TypingViewer from '../../components/typing/TypingViewer';
import Loading from '../../components/common/Loading';
import ROUTES from '../../Routes';
import { pageTitle } from '../../utils/pageTitle';

// Also used for speed tests, which are lessons at another address
const LessonPage = ({ pathFor = ROUTES.LESSON_PAGE }) => {
  const { id } = useParams();
  const { fetchSettings } = useFetchSettings(false);
  const [loaded, setLoaded] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(1);

  useEffect(() => {
    let isCurrent = true; // false once the user has moved on to another lesson
    setLoaded(null);
    setError(null);

    Promise.all([baseApi().get(`/lessons/${id}`), fetchSettings()])
      .then(([{ data: lesson }, settings]) => {
        if (isCurrent) setLoaded({ lesson, settings });
      })
      .catch((loadError) => {
        console.error('Could not load the lesson:', loadError);
        if (!isCurrent) return;
        setError(loadError.response?.status === 404
          ? "This lesson doesn't exist. Please choose another one."
          : "We couldn't load this lesson. Please refresh the page.");
      });

    return () => { isCurrent = false; };
  }, [id]); // Re-run the effect when the id parameter changes

  useEffect(() => {
    if (loaded) document.title = pageTitle(loaded.lesson.title);
  }, [loaded]);

  if (error) return <div className="alert alert-danger m-4" role="alert">{error}</div>;
  if (!loaded) return <div><Loading /></div>;

  const { lesson, settings } = loaded;
  return (
    <div>
      <h1>{lesson.title}</h1>
      <p>{lesson.description}</p>
      <TypingViewer
        key={`${lesson.id}-${attempt}`}
        lesson={lesson}
        settings={settings}
        pathFor={pathFor}
        onRetake={() => setAttempt(attempt + 1)}
      />
    </div>
  );
};

export default LessonPage;
