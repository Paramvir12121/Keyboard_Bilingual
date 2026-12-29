// The rules of the placement test, kept apart from the screen.
import { typeable } from '../../components/keyboard/keyboardLayouts';
import { lessonWords, shuffled, statsOfPiece } from '../../components/typing/typingSession';

export const SECONDS = 60;
const STAGE_LENGTH = 38; // characters: a minute at 40 words per minute goes through all of it
// To pass a stage. Whoever has to look for the letters is slower than this.
const ACCURACY = 90;
const SPEED = 15;

/** { text, stages: [{ topic, next, from, to }] }: a line of words for each stage, from easy to hard. */
export const newTest = (stages, layout) => {
  let text = '';
  const pieces = stages.map(({ topic, next, words }) => {
    const from = text.length;
    shuffled(lessonWords(words)).forEach((word) => {
      if (text.length - from < STAGE_LENGTH) text += `${word} `;
    });
    return { topic, next, from, to: text.length - 1 }; // without the space
  });
  return { text: typeable(text.trim(), layout), stages: pieces };
};

/** The topic to start with: the one after the last stage that went well. */
export const startAfter = (stages, stats) => {
  let topic = stages[0].topic;
  for (const { from, to, next } of stages) {
    if (stats.times.length < to) break; // the time was over
    const { wpm, accuracy } = statsOfPiece(stats, from, to);
    if (wpm < SPEED || accuracy < ACCURACY) break;
    topic = next;
  }
  return topic;
};
