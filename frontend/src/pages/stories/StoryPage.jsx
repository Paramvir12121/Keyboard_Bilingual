import { useEffect, useRef, useState } from 'react';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import { Link, useParams } from 'react-router-dom';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import SaveError from '../../components/common/SaveError';
import TypingArea from '../../components/typing/TypingArea';
import { getPassageScores, getStoryPlaces, resultOf, savePracticeResult, saveStoryPlace } from '../../hooks/practice';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import useSave from '../../hooks/useSave';
import ROUTES from '../../Routes';
import { pageTitle } from '../../utils/pageTitle';
import NotFoundPage from '../errors/NotFoundPage';
import STORIES from './stories.json';
import {
  bestScores, chapterName, existing, isFinished, isRetake, isSame, nextPlace, percentDone, previousPlace,
} from './storyPlace';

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

const scoreText = ({ score, accuracy }) => `${score} WPM, ${accuracy}%`;

const averageOf = (scores, name) => Math.round(scores.reduce((sum, score) => sum + score[name], 0) / scores.length);

const StoryReader = ({ story, settings, savedAt }) => {
  const [place, setPlace] = useState(savedAt);
  const known = useRef(savedAt); // what the server has, as far as this browser knows
  const isTyping = useRef(false);
  const [last, setLast] = useState(null); // the statistics of the passage before
  const saver = useSave();
  const layout = settings.user_learning_layout;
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
  const allScores = Object.values(scores);

  const goTo = (next) => {
    isTyping.current = false;
    setLast(null);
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

  const finishPassage = (stats) => {
    const next = nextPlace(story, place);
    const result = { ...resultOf(stats, layout), ...place };
    if (isRetake(place, known.current, scores[place.passage])) {
      saver.save(() => savePracticeResult({ ...result, kind: 'story', story: story.id }));
    } else {
      known.current = next;
      saver.save(() => saveStoryPlace(story.id, { ...next, result }));
    }
    setNewScores((previous) => [...previous, result]);
    goTo(next);
    setLast(stats);
  };

  const startAgain = () => {
    known.current = START;
    saver.save(() => saveStoryPlace(story.id, START));
    goTo(START);
  };

  const previous = !finished && previousPlace(story, place);
  const following = !finished && nextPlace(story, place);
  const saved = known.current;
  const lastResult = last && `Last passage: ${Math.round(last.wpm)} WPM, ${Math.round(last.accuracy)}% accuracy.`;
  const saveState = last && !saver.error && (saver.saving ? 'Saving your place...' : 'Your place is saved.');

  return (
    <div className="lesson-page">
      <h1>{story.title}</h1>
      <SaveError saver={saver} what="Your place wasn't saved." action="Save My Place" />
      {finished ? (
        <section className="appear">
          <h2>The End</h2>
          <p>You typed all of {story.title}. {lastResult}</p>
          <div className="button-row">
            <Link to={ROUTES.STORIES} className="btn btn-primary">Choose Another Story</Link>
            <Button variant="secondary" onClick={startAgain}>Start Again</Button>
          </div>
        </section>
      ) : (
        <>
          <div className="story-bar">
            <Form.Group controlId="chapter">
              <Form.Label>Chapter</Form.Label>
              <Form.Select
                value={place.chapter}
                onChange={({ target }) => {
                  target.blur(); // the next key is for the story, not for this list
                  goTo({ chapter: Number(target.value), passage: 0 });
                }}
              >
                {story.chapters.map(({ title }, index) => <option key={index} value={index}>{title}</option>)}
              </Form.Select>
            </Form.Group>
            <Form.Group controlId="passage">
              <Form.Label>Passage and Best Score</Form.Label>
              <Form.Select
                value={place.passage}
                onChange={({ target }) => {
                  target.blur();
                  goTo({ ...place, passage: Number(target.value) });
                }}
              >
                {Array.from({ length: story.chapters[place.chapter].passages }, (_, index) => (
                  <option key={index} value={index}>
                    {index + 1}{scores[index] && ` (${scoreText(scores[index])})`}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
            <div className="button-row">
              <Button variant="secondary" disabled={!previous} onClick={() => goTo(previous)}>Previous</Button>
              <Button variant="secondary" disabled={isFinished(story, following)} onClick={() => goTo(following)}>Next</Button>
            </div>
            <p className="story-progress">
              Passage {place.passage + 1} of {story.chapters[place.chapter].passages}
              <span>{percentDone(story, isFinished(story, saved) ? place : saved)}% of the story</span>
              {allScores.length > 0 && (
                <span>
                  Chapter average: {averageOf(allScores, 'score')} WPM, {averageOf(allScores, 'accuracy')}% accuracy
                  {' '}({allScores.length} {allScores.length === 1 ? 'passage' : 'passages'})
                </span>
              )}
              {scoreError && <span>We couldn&apos;t load your scores for this chapter.</span>}
            </p>
            {/* Below the other buttons, so that they stay where they are */}
            {!isSame(place, saved) && !isFinished(story, saved) && (
              <Button variant="secondary" onClick={() => goTo(saved)}>
                Back to {saved.chapter !== place.chapter && `Chapter ${chapterName(story, saved.chapter).split('.')[0]}, `}
                Passage {saved.passage + 1}
              </Button>
            )}
          </div>
          {error && <LoadError heading="h2" title="We couldn't load this chapter" error={error} onRetry={reload} />}
          {!error && loaded?.chapter !== place.chapter && <Loading />}
          {loaded?.chapter === place.chapter && (
            <TypingArea
              text={loaded.passages[place.passage]}
              round={`${place.chapter}-${place.passage}`}
              settings={settings}
              learningLayout={layout}
              onStart={() => { isTyping.current = true; }}
              onFinish={finishPassage}
              continues
              canPause
            >
              <p className="last-passage" role="status">
                {last ? `${lastResult} ${saveState || ''}` : 'Your place is saved after every passage.'}
              </p>
            </TypingArea>
          )}
          <Link to={ROUTES.STORIES}>All Stories</Link>
        </>
      )}
    </div>
  );
};

const LoadedStory = ({ story }) => {
  const { fetchSettings } = useFetchSettings(false);
  const { data, error, reload } = useLoad(() => Promise.all([fetchSettings(), savedPlace(story)]));

  useEffect(() => { document.title = pageTitle(story.title); }, [story]);

  if (error) return <LoadError title="We couldn't load this story" error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  return <StoryReader story={story} settings={data[0]} savedAt={data[1]} />;
};

const StoryPage = () => {
  const { story: id } = useParams();
  const story = STORIES.find((candidate) => candidate.id === id);
  return story ? <LoadedStory key={id} story={story} /> : <NotFoundPage />;
};

export default StoryPage;
