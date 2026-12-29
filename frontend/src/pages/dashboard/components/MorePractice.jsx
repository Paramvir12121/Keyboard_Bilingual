import { Link } from 'react-router-dom';
import ROUTES from '../../../Routes';
import STORIES from '../../stories/stories.json';
import { chapterLabel, isFinished } from '../../stories/storyPlace';

/** What there is besides lessons. `storyPlaces` holds the story that was typed last first. */
const MorePractice = ({ storyPlaces }) => {
  const place = storyPlaces.find(({ story }) => STORIES.some(({ id }) => id === story));
  const story = place && STORIES.find(({ id }) => id === place.story);
  const isOpen = story && !isFinished(story, place);

  const activities = [
    [ROUTES.SWITCH_TRAINING, 'Switch Training', 'Go back and forth between your new layout and your old one, to keep both.'],
    [ROUTES.WEAK_KEYS, 'Weak Keys', 'Words made of the keys you missed most lately.'],
    isOpen
      ? [ROUTES.STORY_PAGE(story.id), `Continue ${story.title}`, story.chapters.length > 1 ? `You stopped in ${chapterLabel(story, place.chapter)}.` : 'You have started it.']
      : [ROUTES.STORIES, 'Stories', 'Type a classic, a few sentences at a time.'],
    [ROUTES.PUZZLES, 'Word Puzzles', 'Find words from their fingers or their letters. No clock.'],
  ];

  return (
    <nav className="more-practice" aria-labelledby="more-practice-title">
      <h2 id="more-practice-title">Besides Lessons</h2>
      <ul>
        {activities.map(([path, title, description]) => (
          <li key={path}>
            <Link to={path}>{title}</Link>
            <p>{description}</p>
            {isOpen && path === ROUTES.STORY_PAGE(story.id) && <Link to={ROUTES.STORIES} className="small-link">All Stories</Link>}
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default MorePractice;
