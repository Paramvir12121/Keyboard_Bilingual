import { useState } from 'react';
import TypingArea from '../../components/typing/TypingArea';
import { typingLanguage } from '../../hooks/goal';
import { t } from '../../i18n/language';

const TEXTS = {
  en: ['take your time and let each finger find its key', 'the quick brown fox jumps over the lazy dog'],
  fr: ['à chaque pas, la forêt révèle un peu de lumière', 'portez ce vieux whisky au juge blond qui fume'],
};

/** A lesson in small, with the settings as they are now. Nothing typed here is saved. */
const TryIt = ({ settings }) => {
  const [round, setRound] = useState(0);
  const texts = TEXTS[typingLanguage(settings)];

  return (
    <section className="try-it" aria-labelledby="try-it-title">
      <h2 id="try-it-title" className="h5">{t('Try It')}</h2>
      <TypingArea
        text={texts[round % texts.length]}
        round={round}
        settings={settings}
        learningLayout={settings.user_learning_layout}
        onFinish={() => setRound(round + 1)}
        fieldLabel={t('Type here to try your settings')}
        hint={t('Click or tap the text and type. Nothing you type here is saved.')}
        onlyInField
      />
    </section>
  );
};

export default TryIt;
