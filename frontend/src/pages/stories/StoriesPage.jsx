import { Link } from 'react-router-dom';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import { getStoryPlaces } from '../../hooks/practice';
import useLoad from '../../hooks/useLoad';
import ROUTES from '../../Routes';
import STORIES from './stories.json';
import { chapterName, existing, isFinished, percentDone } from './storyPlace';

const StoriesPage = () => {
  const { data: places, error, reload } = useLoad(getStoryPlaces);

  if (error) return <LoadError title="We couldn't load your stories" error={error} onRetry={reload} />;
  if (!places) return <Loading />;

  const placeIn = (story) => {
    const place = places.find((candidate) => candidate.story === story.id);
    return place && existing(story, place);
  };

  return (
    <div className="lesson-page">
      <h1>Stories</h1>
      <p>
        Type a classic, a few sentences at a time. Stop whenever you like: your place is saved after every
        passage, and you can go on from any browser. Stories use every letter, so learn the three rows first.
      </p>
      <ul className="story-list">
        {STORIES.map((story) => {
          const place = placeIn(story);
          const finished = place && isFinished(story, place);
          return (
            <li key={story.id}>
              <div>
                <h2>{story.title}</h2>
                <p>{story.author}, {story.year}. {story.description}</p>
                <p className="story-place">
                  {!place && `${story.chapters.length} chapters`}
                  {finished && 'Finished'}
                  {place && !finished && `${chapterName(story, place.chapter)}, ${percentDone(story, place)}% done`}
                </p>
              </div>
              <Link to={ROUTES.STORY_PAGE(story.id)} className={`btn btn-${place && !finished ? 'primary' : 'secondary'}`}>
                {!place ? 'Start' : finished ? 'Open' : 'Continue'}
                <span className="visually-hidden"> {story.title}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link to={ROUTES.DASHBOARD}>Back to Dashboard</Link>
    </div>
  );
};

export default StoriesPage;
