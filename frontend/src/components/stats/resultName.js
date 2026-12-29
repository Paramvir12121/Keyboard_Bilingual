import STORIES from '../../pages/stories/stories.json';
import { chapterName } from '../../pages/stories/storyPlace';

/**
 * What was typed: a lesson, or ['Dracula', 'Chapter 3, Passage 12'] for a story. `isShort` is for
 * little space: ['Dracula', 'c3, p12']. Stories typed before their place was stored are only a 'Story'.
 */
export const resultName = ({ name, story: id, chapter, passage }, isShort = false) => {
  const story = STORIES.find((candidate) => candidate.id === id);
  if (!story) return [name];
  const title = chapterName(story, chapter);
  const number = title.match(/^\d+(?=\. )/); // letters and parts have none
  const chapterText = number ? `${isShort ? 'c' : 'Chapter '}${number}` : title;
  const passageText = `${isShort ? 'p' : 'Passage '}${passage + 1}`;
  return [story.title, story.chapters.length > 1 ? `${chapterText}, ${passageText}` : passageText];
};
