import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import { Link } from 'react-router-dom';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import { getStoryPlaces } from '../../hooks/practice';
import useLoad from '../../hooks/useLoad';
import ROUTES from '../../Routes';
import { SORTINGS, findStories } from './findStories';
import STORIES from './stories.json';
import { chapterName, existing, isFinished, percentDone, totalPassages } from './storyPlace';

const sizeOf = (story) => {
  const chapters = story.chapters.length;
  return `${chapters > 1 ? `${chapters} chapters, ` : ''}${totalPassages(story).toLocaleString('en')} passages`;
};

const StoryItem = ({ story, place }) => {
  const finished = place && isFinished(story, place);
  return (
    <li>
      <div>
        <h2>{story.title}</h2>
        <p>{story.author}, {story.year}. {story.genre}. {story.description}</p>
        <p className="story-place">
          {sizeOf(story)}
          {finished && ', finished'}
          {place && !finished && `. ${story.chapters.length > 1 ? `${chapterName(story, place.chapter)}, ` : ''}${percentDone(story, place)}% done`}
        </p>
      </div>
      <Link to={ROUTES.STORY_PAGE(story.id)} className={`btn btn-${place && !finished ? 'primary' : 'secondary'}`}>
        {!place ? 'Start' : finished ? 'Open' : 'Continue'}
        <span className="visually-hidden"> {story.title}</span>
      </Link>
    </li>
  );
};

const StoriesPage = () => {
  const { data: places, error, reload } = useLoad(getStoryPlaces);
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState('recent');

  if (error) return <LoadError title="We couldn't load your stories" error={error} onRetry={reload} />;
  if (!places) return <Loading />;

  const placeIn = (story) => {
    const place = places.find((candidate) => candidate.story === story.id);
    return place && existing(story, place);
  };
  const found = findStories(STORIES, { search, sorting, typed: places.map(({ story }) => story) });

  return (
    <div className="lesson-page">
      <h1>Stories</h1>
      <p>
        Type a classic, a few sentences at a time. Stop whenever you like: your place is saved after every
        passage, and you can go on from any browser. Stories use every letter, so learn the three rows first.
      </p>
      <div className="story-search" role="search">
        <Form.Group controlId="story-search">
          <Form.Label>Search</Form.Label>
          <Form.Control
            type="search"
            autoComplete="off"
            placeholder="Title, author or genre"
            value={search}
            onChange={({ target }) => setSearch(target.value)}
          />
        </Form.Group>
        <Form.Group controlId="story-sorting">
          <Form.Label>Sort By</Form.Label>
          <Form.Select value={sorting} onChange={({ target }) => setSorting(target.value)}>
            {Object.entries(SORTINGS).map(([code, [name]]) => <option key={code} value={code}>{name}</option>)}
          </Form.Select>
        </Form.Group>
      </div>
      <p className="story-count" role="status">{found.length === 1 ? '1 story' : `${found.length} stories`}</p>
      {found.length > 0 ? (
        <ul className="story-list">
          {found.map((story) => <StoryItem key={story.id} story={story} place={placeIn(story)} />)}
        </ul>
      ) : (
        <div className="story-list">
          <p>No story matches your search. Try fewer words, or a genre such as horror or fantasy.</p>
          <Button variant="secondary" onClick={() => setSearch('')}>Show All Stories</Button>
        </div>
      )}
      <Link to={ROUTES.DASHBOARD}>Back to Dashboard</Link>
    </div>
  );
};

export default StoriesPage;
