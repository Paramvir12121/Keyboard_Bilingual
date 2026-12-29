import { useEffect, useRef, useState } from 'react';
import Button from 'react-bootstrap/Button';
import { Link, useParams } from 'react-router-dom';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import SaveError from '../../components/common/SaveError';
import TypingArea from '../../components/typing/TypingArea';
import { statsOfPiece, statsTogether } from '../../components/typing/typingSession';
import { getPassageScores, getStoryPlaces, resultOf, savePracticeResult, saveStoryPlace } from '../../hooks/practice';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import useSave from '../../hooks/useSave';
import ROUTES from '../../Routes';
import { pageTitle } from '../../utils/pageTitle';
import NotFoundPage from '../errors/NotFoundPage';
import ChapterSummary from './ChapterSummary';
import StoryBar from './StoryBar';
import { passagesAtOnce, textsAt } from './passageLength';
import STORIES from './stories.json';
import { bestScores, existing, isFinished, isRetake, isSame, nextPlace } from './storyPlace';
import { percent, t, wpm } from '../../i18n/language';

const START = { chapter: 0, passage: 0 };

/** The passages of a chapter. */
const loadChapter = async (story, chapter) => {
  const response = await fetch(`/story-texts/${story.id}/${chapter + 1}.json`);
  if (!response.ok) throw new Error(`Chapter ${chapter + 1} of ${story.id}: ${response.status}`);
  return response.json();
};

const savedPlace = async (story) => {
  const place = (await getStoryPlaces()).find((candidate) => candidate.story === story.id);
  return existing(story, place || START);
};

const PREVIEW = 160; // letters of the next passage in focus mode

/** The beginning of a text, up to a whole word. */
const beginningOf = (text) => (text.length <= PREVIEW ? text : `${text.slice(0, text.lastIndexOf(' ', PREVIEW))}...`);

const StoryReader = ({ story, settings, savedAt }) => {
  const [place, setPlace] = useState(savedAt);
  const known = useRef(savedAt); // what the server has, as far as this browser knows
  const isTyping = useRef(false);
  const [last, setLast] = useState(null); // the statistics of the passage before
  const saver = useSave();
  const layout = settings.user_learning_layout;
  const { updateSettings } = useFetchSettings(false);
  const [length, setLength] = useState(settings.passage_length || 'medium'); // an older backend doesn't have it
  const [firstHalf, setFirstHalf] = useState(null); // its statistics, while the second half is typed
  const [summary, setSummary] = useState(null); // of the chapter that was just finished
  const [isFocused, setIsFocused] = useState(false); // nothing but the text
  const finished = isFinished(story, place);

  const { data: loaded, error, reload } = useLoad(
    async () => ({ chapter: place.chapter, passages: finished ? [] : await loadChapter(story, place.chapter) }),
    [place.chapter],
  );

  // The story can be typed without the scores, so an error only leaves them out
  const { data: savedScores, error: scoreError } = useLoad(
    async () => (finished ? [] : getPassageScores(story.id, place.chapter)),
    [place.chapter],
  );
  const [newScores, setNewScores] = useState([]); // typed since this page was opened
  const scores = bestScores(savedScores || [], newScores.filter(({ chapter }) => chapter === place.chapter));

  const goTo = (next) => {
    isTyping.current = false;
    setLast(null);
    setFirstHalf(null);
    setSummary(null);
    setPlace(next);
  };

  // This page may have been open here while the user went on in another browser
  useEffect(() => {
    const catchUp = async () => {
      if (document.visibilityState !== 'visible' || isTyping.current || saver.isPending()) return;
      const saved = await savedPlace(story).catch(() => null);
      if (!saved || isTyping.current || saver.isPending() || isSame(saved, known.current)) return;
      known.current = saved;
      goTo(saved);
    };
    document.addEventListener('visibilitychange', catchUp);
    window.addEventListener('focus', catchUp);
    return () => {
      document.removeEventListener('visibilitychange', catchUp);
      window.removeEventListener('focus', catchUp);
    };
  }, []);

  // The header and the footer belong to App
  useEffect(() => {
    document.body.classList.toggle('focus-mode', isFocused && !finished);
    return () => document.body.classList.remove('focus-mode');
  }, [isFocused, finished]);

  const changeLength = (value) => {
    isTyping.current = false;
    setFirstHalf(null);
    setLength(value);
    // Not worth an error message: it works here all the same, and is only forgotten
    updateSettings({ passage_length: value }).catch((problem) => console.error('Could not save the length:', problem));
  };

  const passages = loaded?.chapter === place.chapter ? loaded.passages : null;
  const texts = passages && !finished ? textsAt(passages, place.passage, length) : [];
  const part = firstHalf ? 1 : 0;

  const finishText = (stats) => {
    if (part + 1 < texts.length) {
      setFirstHalf(stats);
      setLast(stats);
      return;
    }
    // One result for each passage, also when several were typed at once
    const count = passagesAtOnce(length, place.passage, passages.length);
    let start = 0;
    let next = place;
    const results = passages.slice(place.passage, place.passage + count).map((text) => {
      const end = start + text.length;
      const own = count > 1 ? statsOfPiece(stats, start, end) : firstHalf ? statsTogether(firstHalf, stats) : stats;
      start = end; // with the space before the next passage
      const result = { ...resultOf(own, layout), ...next };
      const isAgain = isRetake(next, known.current, scores[next.passage]);
      next = nextPlace(story, next);
      if (isAgain) {
        saver.save(() => savePracticeResult({ ...result, kind: 'story', story: story.id }));
      } else {
        const nextSaved = next;
        known.current = nextSaved;
        saver.save(() => saveStoryPlace(story.id, { ...nextSaved, result }));
      }
      return { ...result, error_keys: Object.entries(result.error_keys).map(([key, times]) => `${key}:${times}`) };
    });
    setNewScores((previous) => [...previous, ...results]);
    goTo(next);
    setLast(firstHalf ? statsTogether(firstHalf, stats) : stats);
    if (next.chapter !== place.chapter) {
      const chapterScores = Object.values(bestScores(Object.values(scores), results));
      setSummary({ chapter: place.chapter, scores: chapterScores, passages });
    }
  };

  const startAgain = () => {
    known.current = START;
    saver.save(() => saveStoryPlace(story.id, START));
    goTo(START);
  };

  const upcoming = passages && (texts[part + 1] || passages[place.passage + passagesAtOnce(length, place.passage, passages.length)]);
  const lastResult = last && t(firstHalf ? 'First part: {speed}, {accuracy} accuracy.' : 'Last passage: {speed}, {accuracy} accuracy.', {
    speed: wpm(Math.round(last.wpm)), accuracy: percent(Math.round(last.accuracy)),
  });
  const saveState = last && !firstHalf && !saver.error && (saver.saving ? t('Saving your place...') : t('Your place is saved.'));

  return (
    <div className="lesson-page">
      <div className="story-title">
        <h1>{story.title}</h1>
        {!finished && (
          <Button variant="secondary" aria-pressed={isFocused} onClick={() => setIsFocused(!isFocused)}>
            {isFocused ? t('Leave Focus Mode') : t('Focus Mode')}
          </Button>
        )}
      </div>
      <SaveError saver={saver} what={t("Your place wasn't saved.")} action={t('Save My Place')} />
      {finished ? (
        <section className="appear">
          <h2>{t('The End')}</h2>
          <p>{t('You typed all of {title}. {lastResult}', { title: story.title, lastResult })}</p>
          {summary && <ChapterSummary {...summary} />}
          <div className="button-row">
            <Link to={ROUTES.STORIES} className="btn btn-primary">{t('Choose Another Story')}</Link>
            <Button variant="secondary" onClick={startAgain}>{t('Start Again')}</Button>
          </div>
        </section>
      ) : summary ? (
        <section className="appear">
          <h2>{t('You Finished {title}', { title: story.chapters[summary.chapter].title })}</h2>
          <ChapterSummary {...summary} />
          <p role="status">{saveState}</p>
          <Button onClick={() => goTo(place)}>{t('Start {title}', { title: story.chapters[place.chapter].title })}</Button>
        </section>
      ) : (
        <>
          <StoryBar
            story={story}
            place={place}
            saved={known.current}
            scores={scores}
            scoreError={scoreError}
            length={length}
            part={[part + 1, texts.length]}
            onGoTo={goTo}
            onLength={changeLength}
          />
          {error && <LoadError heading="h2" title={t("We couldn't load this chapter")} error={error} onRetry={reload} />}
          {!error && !passages && <Loading />}
          {passages && (
            <TypingArea
              text={texts[part]}
              round={`${place.chapter}-${place.passage}-${length}-${part}`}
              settings={isFocused ? { ...settings, show_keyboard: false } : settings}
              learningLayout={layout}
              onStart={() => { isTyping.current = true; }}
              onFinish={finishText}
              continues
              canPause
            >
              {isFocused && upcoming && <p className="upcoming">{beginningOf(upcoming)}</p>}
              <p className="last-passage" role="status">
                {last ? `${lastResult} ${saveState || ''}` : t('Your place is saved after every passage.')}
              </p>
            </TypingArea>
          )}
          <Link to={ROUTES.STORIES}>{t('All Stories')}</Link>
        </>
      )}
    </div>
  );
};

const LoadedStory = ({ story }) => {
  const { fetchSettings } = useFetchSettings(false);
  const { data, error, reload } = useLoad(() => Promise.all([fetchSettings(), savedPlace(story)]));

  useEffect(() => { document.title = pageTitle(story.title); }, [story]);

  if (error) return <LoadError title={t("We couldn't load this story")} error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  return <StoryReader story={story} settings={data[0]} savedAt={data[1]} />;
};

const StoryPage = () => {
  const { story: id } = useParams();
  const story = STORIES.find((candidate) => candidate.id === id);
  return story ? <LoadedStory key={id} story={story} /> : <NotFoundPage />;
};

export default StoryPage;
