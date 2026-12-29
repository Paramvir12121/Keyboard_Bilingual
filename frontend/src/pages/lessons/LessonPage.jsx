import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import baseApi from '../../hooks/baseApi';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import TypingViewer from '../../components/typing/TypingViewer';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import ROUTES from '../../Routes';
import { pageTitle } from '../../utils/pageTitle';
import { t } from '../../i18n/language';

// Also used for speed tests, which are lessons at another address
const LessonPage = ({ pathFor = ROUTES.LESSON_PAGE }) => {
  const { id } = useParams();
  const { fetchSettings } = useFetchSettings(false);
  const [attempt, setAttempt] = useState(1);
  const [retakes, setRetakes] = useState({}); // the speeds since the page was loaded, by lesson
  const { data: loaded, error, reload } = useLoad(async () => {
    const [{ data: lesson }, settings] = await Promise.all([baseApi().get(`/lessons/${id}`), fetchSettings()]);
    return { lesson, settings };
  }, [id]);

  useEffect(() => {
    if (loaded) document.title = pageTitle(loaded.lesson.title);
  }, [loaded]);

  if (error?.response?.status === 404) {
    return (
      <div className="message-page">
        <h1>{t('Lesson Not Found')}</h1>
        <p>{t("This lesson doesn't exist. It may have been replaced by a newer one.")}</p>
        <Link to={ROUTES.LESSON_LIST} className="btn btn-primary">{t('Choose Another Lesson')}</Link>
      </div>
    );
  }
  if (error) return <LoadError title={t("We couldn't load this lesson")} error={error} onRetry={reload} />;
  if (!loaded) return <Loading />;

  const { lesson, settings } = loaded;
  const retaken = retakes[lesson.id] || [];
  return (
    <div className="lesson-page">
      <h1>{lesson.title}</h1>
      <p>{lesson.description}</p>
      <TypingViewer
        key={`${lesson.id}-${attempt}`}
        lesson={lesson}
        settings={settings}
        pathFor={pathFor}
        earlierSpeeds={[...(lesson.earlier_speeds || []), ...retaken]}
        onRetake={(speed) => {
          setRetakes({ ...retakes, [lesson.id]: [...retaken, speed] });
          setAttempt(attempt + 1);
        }}
      />
    </div>
  );
};

export default LessonPage;
