import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import { Link, useSearchParams } from 'react-router-dom';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import { getStoryPlaces } from '../../hooks/practice';
import { typingLanguage } from '../../hooks/goal';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import ROUTES from '../../Routes';
import { SORTINGS, findStories } from './findStories';
import STORIES from './stories.json';
import { chapterName, existing, isFinished, percentDone, totalPassages } from './storyPlace';
import { LANGUAGES, getLanguage, languageName, percent, t } from '../../i18n/language';

const sizeOf = (story) => {
  const chapters = story.chapters.length;
  const passages = t('{count} passages', { count: totalPassages(story).toLocaleString(getLanguage()) });
  return chapters > 1 ? `${t('{count} chapters', { count: chapters })}, ${passages}` : passages;
};

const placeText = (story, place) => {
  const done = t('{share} done', { share: percent(percentDone(story, place)) });
  return story.chapters.length > 1 ? `${chapterName(story, place.chapter)}, ${done}` : done;
};

const StoryItem = ({ story, place }) => {
  const finished = place && isFinished(story, place);
  return (
    <li>
      <div>
        <h2 lang={story.language}>{story.title}</h2>
        <p>{story.author}, {story.year}. {t(story.genre)}. {t(story.description)}</p>
        <p className="story-place">
          {sizeOf(story)}
          {finished && `, ${t('finished')}`}
          {place && !finished && `. ${placeText(story, place)}`}
        </p>
      </div>
      <Link to={ROUTES.STORY_PAGE(story.id)} className={`btn btn-${place && !finished ? 'primary' : 'secondary'}`}>
        {!place ? t('Start') : finished ? t('Open') : t('Continue')}
        <span className="visually-hidden"> {story.title}</span>
      </Link>
    </li>
  );
};

/** In the language that the user types in, or that of ?language=, until they choose another one. */
const Stories = ({ places, settings }) => {
  const [query] = useSearchParams();
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState('recent');
  const [language, setLanguage] = useState(() => query.get('language') ?? typingLanguage(settings));

  const placeIn = (story) => {
    const place = places.find((candidate) => candidate.story === story.id);
    return place && existing(story, place);
  };
  const found = findStories(STORIES, { search, sorting, language, typed: places.map(({ story }) => story) });

  return (
    <div className="lesson-page">
      <h1>{t('Stories')}</h1>
      <p>
        {t('Type a classic, a few sentences at a time. Stop whenever you like: your place is saved after every passage, and you can go on from any browser. Stories use every letter, so learn the three rows first.')}
      </p>
      <div className="story-search" role="search">
        <Form.Group controlId="story-search">
          <Form.Label>{t('Search')}</Form.Label>
          <Form.Control
            type="search"
            autoComplete="off"
            placeholder={t('Title, author or genre')}
            value={search}
            onChange={({ target }) => setSearch(target.value)}
          />
        </Form.Group>
        <Form.Group controlId="story-sorting">
          <Form.Label>{t('Sort By')}</Form.Label>
          <Form.Select value={sorting} onChange={({ target }) => setSorting(target.value)}>
            {Object.entries(SORTINGS).map(([code, [name]]) => <option key={code} value={code}>{t(name)}</option>)}
          </Form.Select>
        </Form.Group>
        <Form.Group controlId="story-language">
          <Form.Label>{t('Language')}</Form.Label>
          <Form.Select value={language} onChange={({ target }) => setLanguage(target.value)}>
            {LANGUAGES.map(([code]) => <option key={code} value={code}>{languageName(code)}</option>)}
            <option value="">{t('All Languages')}</option>
          </Form.Select>
        </Form.Group>
      </div>
      <p className="story-count" role="status">{found.length === 1 ? t('1 story') : t('{count} stories', { count: found.length })}</p>
      {found.length > 0 ? (
        <ul className="story-list">
          {found.map((story) => <StoryItem key={story.id} story={story} place={placeIn(story)} />)}
        </ul>
      ) : (
        <div className="story-list">
          <p>{t('No story matches your search. Try fewer words, or a genre such as horror or fantasy.')}</p>
          <Button variant="secondary" onClick={() => { setSearch(''); setLanguage(''); }}>{t('Show All Stories')}</Button>
        </div>
      )}
      <Link to={ROUTES.DASHBOARD}>{t('Back to Dashboard')}</Link>
    </div>
  );
};

const StoriesPage = () => {
  const { fetchSettings } = useFetchSettings(false);
  const { data, error, reload } = useLoad(() => Promise.all([getStoryPlaces(), fetchSettings()]));
  if (error) return <LoadError title={t("We couldn't load your stories")} error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  return <Stories places={data[0]} settings={data[1]} />;
};

export default StoriesPage;
