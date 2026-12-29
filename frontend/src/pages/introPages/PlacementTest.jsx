import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import { layoutName } from '../../components/keyboard/keyboardLayouts';
import TypingArea from '../../components/typing/TypingArea';
import { getPlacementTest } from '../../hooks/getLessons';
import useLoad from '../../hooks/useLoad';
import { newTest, SECONDS, startAfter } from './placement';
import { t } from '../../i18n/language';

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

  return (
    <>
      <div className="title-row">
        <h1>{t('Placement Test')}</h1>
        <Button variant="secondary" onClick={() => onDone(stages[0].topic)}>{t("I'm New to {layout}", { layout: layoutName(layout) })}</Button>
      </div>
      <p>
        {t('Type for up to a minute on {layout}. It starts with the home row and gets harder. You see where your lessons start afterward, and nothing here counts in your statistics.', { layout: layoutName(layout) })}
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
