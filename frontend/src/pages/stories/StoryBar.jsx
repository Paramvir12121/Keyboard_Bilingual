import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import { PASSAGE_LENGTHS, passagesAtOnce } from './passageLength';
import { isFinished, isSame, percentDone, placeName, previousPlace, nextPlace } from './storyPlace';

const averageOf = (scores, name) => Math.round(scores.reduce((sum, score) => sum + score[name], 0) / scores.length);

/** A list that gives the keyboard back once something is chosen: the next key is for the story. */
const Choice = ({ id, label, value, onChange, children }) => (
  <Form.Group controlId={id}>
    <Form.Label>{label}</Form.Label>
    <Form.Select
      value={value}
      onChange={({ target }) => {
        target.blur();
        onChange(target.value);
      }}
    >
      {children}
    </Form.Select>
  </Form.Group>
);

/**
 * Where the user is in the story, and the ways to other places. `saved` is where they go on next time,
 * `scores` the best ones of this chapter by passage, and `part` is [number, count] within a passage.
 */
const StoryBar = ({ story, place, saved, scores, scoreError, length, part, onGoTo, onLength }) => {
  const { chapter, passage } = place;
  const count = story.chapters[chapter].passages;
  const last = passage + passagesAtOnce(length, passage, count) - 1;
  const step = passagesAtOnce(length, 0, count);
  const allScores = Object.values(scores);
  const previous = passage ? { chapter, passage: Math.max(0, passage - step) } : previousPlace(story, place);
  const next = nextPlace(story, { chapter, passage: last });

  return (
    <div className="story-bar">
      {story.chapters.length > 1 && (
        <Choice id="chapter" label="Chapter" value={chapter} onChange={(value) => onGoTo({ chapter: Number(value), passage: 0 })}>
          {story.chapters.map(({ title }, index) => <option key={index} value={index}>{title}</option>)}
        </Choice>
      )}
      <Choice id="passage" label="Passage and Best Score" value={passage} onChange={(value) => onGoTo({ chapter, passage: Number(value) })}>
        {Array.from({ length: count }, (_, index) => (
          <option key={index} value={index}>
            {index + 1}{scores[index] && ` (${scores[index].score} WPM, ${scores[index].accuracy}%)`}
          </option>
        ))}
      </Choice>
      <Choice id="passage-length" label="Passage Length" value={length} onChange={onLength}>
        {PASSAGE_LENGTHS.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
      </Choice>
      <div className="button-row">
        <Button variant="secondary" disabled={!previous} onClick={() => onGoTo(previous)}>Previous</Button>
        <Button variant="secondary" disabled={isFinished(story, next)} onClick={() => onGoTo(next)}>Next</Button>
        {/* Last, so that the other two stay where they are */}
        {!isSame(place, saved) && !isFinished(story, saved) && (
          <Button variant="secondary" onClick={() => onGoTo(saved)}>Back to {placeName(story, saved, chapter)}</Button>
        )}
      </div>
      <p className="story-progress">
        {last > passage ? `Passages ${passage + 1} to ${last + 1}` : `Passage ${passage + 1}`} of {count}
        {part[1] > 1 && `, part ${part[0]} of ${part[1]}`}
        <span>{percentDone(story, isFinished(story, saved) ? place : saved)}% of the story</span>
        {allScores.length > 0 && (
          <span>
            {story.chapters.length > 1 ? 'Chapter average' : 'Average'}: {averageOf(allScores, 'score')} WPM, {averageOf(allScores, 'accuracy')}% accuracy
            {' '}({allScores.length} {allScores.length === 1 ? 'passage' : 'passages'})
          </span>
        )}
        {scoreError && <span>We couldn&apos;t load your scores for this chapter.</span>}
      </p>
    </div>
  );
};

export default StoryBar;
