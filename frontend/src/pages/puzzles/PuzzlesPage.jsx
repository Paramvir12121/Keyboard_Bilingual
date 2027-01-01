import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import { Link } from 'react-router-dom';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import { getPracticeWords } from '../../hooks/practice';
import useFetchSettings from '../../hooks/useFetchSettings';
import { typingLanguage } from '../../hooks/goal';
import useLoad from '../../hooks/useLoad';
import ROUTES from '../../Routes';
import FingerCode from './FingerCode';
import WordHunt from './WordHunt';
import { plainWords } from './puzzles';
import { t } from '../../i18n/language';

const PUZZLES = { 'Finger Code': FingerCode, 'Word Hunt': WordHunt };

/** More words than the lessons have, to accept what people find. Without them, only the lessons' words count. */
const loadDictionary = async (language) => {
  try {
    const response = await fetch(language === 'fr' ? '/words-fr.txt' : '/words.txt');
    if (!response.ok) throw new Error(response.status);
    return new Set((await response.text()).split('\n'));
  } catch (error) {
    console.error('Could not load the dictionary:', error);
    return new Set();
  }
};

const PuzzlesPage = () => {
  const { fetchSettings } = useFetchSettings(false);
  const { data, error, reload } = useLoad(() => {
    const loading = fetchSettings();
    return Promise.all([getPracticeWords(), loading, loading.then((settings) => loadDictionary(typingLanguage(settings)))]);
  });
  const [name, setName] = useState('Finger Code');

  if (error) return <LoadError title={t("We couldn't load the puzzles")} error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const [{ words, all_words: allWords, layout, keys }, settings, more] = data;
  const Puzzle = PUZZLES[name];
  const dictionary = new Set([...plainWords(allWords, keys), ...more]);

  return (
    <div className="lesson-page">
      <h1>{t('Word Puzzles')}</h1>
      <div className="topics" role="group" aria-label={t('Puzzles')}>
        {Object.keys(PUZZLES).map((title) => (
          <Button
            key={title}
            active={title === name}
            aria-pressed={title === name}
            onClick={() => setName(title)}
            className="toggle-button topic-button"
          >
            {t(title)}
          </Button>
        ))}
      </div>
      <section className="appear" key={name} aria-labelledby="puzzle-title">
        <h2 id="puzzle-title">{t(name)}</h2>
        <Puzzle words={plainWords(words, keys)} dictionary={dictionary} layout={layout} keys={keys} settings={settings} />
      </section>
      <Link to={ROUTES.DASHBOARD}>{t('Back to Dashboard')}</Link>
    </div>
  );
};

export default PuzzlesPage;
