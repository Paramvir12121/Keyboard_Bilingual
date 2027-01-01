import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import { layoutName } from '../../components/keyboard/keyboardLayouts';
import TypingArea from '../../components/typing/TypingArea';
import { getPlacementTest } from '../../hooks/getLessons';
import useLoad from '../../hooks/useLoad';
import { newTest, SECONDS, startAfter } from './placement';
import { goalOf, typingLanguage } from '../../hooks/goal';
import { languageName, t } from '../../i18n/language';

/** Calls `onDone` with the topic to start with, and the statistics if the test was taken. */
const PlacementTest = ({ settings, onDone }) => {
  const layout = settings.user_learning_layout;
  const { data, error, reload } = useLoad(getPlacementTest);
  if (error) return <LoadError title={t("We couldn't load the placement test")} error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  return <Test stages={data.stages} settings={settings} layout={layout} onDone={onDone} />;
};

const Test = ({ stages, settings, layout, onDone }) => {
  const [test] = useState(() => newTest(stages, layout));
  const isLanguage = goalOf(settings) === 'language';
  const language = typingLanguage(settings);
  const knowsLetters = isLanguage && stages[1].topic !== 'Top Row';

  return (
    <>
      <div className="title-row">
        <h1>{isLanguage ? t('Test in {language}', { language: languageName(language, true) }) : t('Placement Test')}</h1>
        <Button variant="secondary" onClick={() => onDone(knowsLetters ? stages[0].next : stages[0].topic)}>{isLanguage ? t('Skip the Test') : t("I'm New to {layout}", { layout: layoutName(layout) })}</Button>
      </div>
      <p>
        {knowsLetters
          ? t('Type for up to a minute on {layout}. Words come first, then what is harder. You see where your lessons start afterward, and nothing here counts in your statistics.', { layout: layoutName(layout) })
          : t('Type for up to a minute on {layout}. It starts with the home row and gets harder. You see where your lessons start afterward, and nothing here counts in your statistics.', { layout: layoutName(layout) })}
      </p>
      <TypingArea
        text={test.text}
        settings={{ ...settings, show_keyboard: true }}
        learningLayout={layout}
        limit={SECONDS}
        onFinish={(stats) => onDone(startAfter(test.stages, stats), stats)}
      />
    </>
  );
};

export default PlacementTest;
