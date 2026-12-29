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
  const [isFocused, setIsFocused] = useState(false);
  const [otherWords, setOtherWords] = useState({}); // for the next try, by lesson
  const [isBusy, setIsBusy] = useState(false);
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
  const retake = async (speed) => {
    setIsBusy(true);
    try {
      const { data: { words } } = await baseApi().get(`/lessons/${lesson.id}`);
      setOtherWords({ ...otherWords, [lesson.id]: { words } });
    } catch (problem) {
      console.error('Could not load other words:', problem); // the same ones will do
    }
    setIsBusy(false);
    setRetakes({ ...retakes, [lesson.id]: [...retaken, speed] });
    setAttempt(attempt + 1);
  };
  return (
    <div className="lesson-page">
      <TypingViewer
        key={`${lesson.id}-${attempt}`}
        lesson={{ ...lesson, ...otherWords[lesson.id] }}
        settings={settings}
        pathFor={pathFor}
        earlierSpeeds={[...(lesson.earlier_speeds || []), ...retaken]}
        onRetake={retake}
        isBusy={isBusy}
        isFocused={isFocused}
        onFocus={setIsFocused}
      />
    </div>
  );
};

export default LessonPage;
