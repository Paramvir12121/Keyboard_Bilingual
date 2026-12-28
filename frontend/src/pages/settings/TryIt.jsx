import { useState } from 'react';
import TypingArea from '../../components/typing/TypingArea';

const TEXTS = ['take your time and let each finger find its key', 'the quick brown fox jumps over the lazy dog'];

/** A lesson in small, with the settings as they are now. Nothing typed here is saved. */
const TryIt = ({ settings }) => {
  const [round, setRound] = useState(0);

  return (
    <section className="try-it" aria-labelledby="try-it-title">
      <h2 id="try-it-title" className="h5">Try It</h2>
      <TypingArea
        text={TEXTS[round % TEXTS.length]}
        round={round}
        settings={settings}
        learningLayout={settings.user_learning_layout}
        onFinish={() => setRound(round + 1)}
        fieldLabel="Type here to try your settings"
        hint="Click or tap the text and type. Nothing you type here is saved."
        onlyInField
      />
    </section>
  );
};

export default TryIt;
