import { Link } from 'react-router-dom';
import ROUTES from '../../../Routes';
import STORIES from '../../stories/stories.json';
import { chapterLabel, isFinished } from '../../stories/storyPlace';
import { t } from '../../../i18n/language';

/** What there is besides lessons, for a goal of goalOf. `storyPlaces` holds the story that was typed last first. */
const MorePractice = ({ storyPlaces, goal }) => {
  const place = storyPlaces.find(({ story }) => STORIES.some(({ id }) => id === story));
  const story = place && STORIES.find(({ id }) => id === place.story);
  const isOpen = story && !isFinished(story, place);

  const activities = [
    goal === 'layout'
      ? [ROUTES.SWITCH_TRAINING, 'Switch Training', 'Go back and forth between your new layout and your old one, to keep both.']
      : [ROUTES.SPEED_TEST, 'Speed Tests', 'Common words, always the same ones, to compare your speed.'],
    [ROUTES.WEAK_KEYS, 'Weak Keys', 'Words made of the keys you missed most lately.'],
    isOpen
      ? [ROUTES.STORY_PAGE(story.id), t('Continue {title}', { title: story.title }), story.chapters.length > 1 ? t('You stopped in {chapter}.', { chapter: chapterLabel(story, place.chapter) }) : t('You have started it.')]
      : [ROUTES.STORIES, 'Stories', 'Type a classic, a few sentences at a time.'],
    [ROUTES.PUZZLES, 'Word Puzzles', 'Find words from their fingers or their letters. No clock.'],
  ];

  return (
    <nav className="more-practice" aria-labelledby="more-practice-title">
      <h2 id="more-practice-title">{t('Besides Lessons')}</h2>
      <ul>
        {activities.map(([path, title, description]) => (
          <li key={path}>
            <Link to={path}>{t(title)}</Link>
            <p>{t(description)}</p>
            {isOpen && path === ROUTES.STORY_PAGE(story.id) && <Link to={ROUTES.STORIES} className="small-link">{t('All Stories')}</Link>}
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default MorePractice;
