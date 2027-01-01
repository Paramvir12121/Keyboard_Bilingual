// The questions of the setup, a screen for each. They call `onAnswer`; SetupPage knows what comes next.
import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import DetectLayout from '../../components/keyboard/DetectLayout';
import { fingerFor } from '../../components/keyboard/fingers';
import { LAYOUTS, hasAccents, layoutName, topRow } from '../../components/keyboard/keyboardLayouts';
import { AIMS } from '../../hooks/goal';
import STORIES from '../stories/stories.json';
import { Choices, StepTitle } from './SetupStep';
import { LANGUAGES, getLanguage, languageName, t } from '../../i18n/language';

const onSubmit = (answer) => (event) => {
  event.preventDefault();
  answer();
};

export const GoalQuestion = ({ value, isNewcomer, onAnswer, onLookAround, isFirst }) => {
  const [goal, setGoal] = useState(value);
  return (
    <form className="setup" onSubmit={onSubmit(() => onAnswer(goal))}>
      <StepTitle step={1} title={t('What would you like to do?')} focus={!isFirst} />
      <p className="setup-help">
        {isNewcomer && `${t('Welcome to Keyboard Bilingual!')} `}{t('Your answer decides which questions, lessons and stats you get. You can change it in Settings at any time.')}
      </p>
      <Choices
        label={t('Your goal')}
        options={AIMS.map(([code, name, description]) => ({ value: code, name: t(name), description: t(description) }))}
        value={goal}
        onChange={setGoal}
        isList
      />
      <div className="button-row">
        <Button type="submit">{t('Continue')}</Button>
        {isNewcomer && <Button variant="secondary" onClick={onLookAround}>{t('Just Look Around')}</Button>}
      </div>
    </form>
  );
};

export const LayoutQuestion = ({ value, onAnswer, onBack }) => {
  const [layout, setLayout] = useState(value);
  return (
    <form className="setup" onSubmit={onSubmit(() => onAnswer(layout))}>
      <StepTitle step={2} title={t('Which layout do you want to learn?')} onBack={onBack} />
      <p className="setup-help">{t('A layout decides which letter each key types. Coming from QWERTY, Colemak moves the fewest keys.')}</p>
      <Choices
        label={t('Layouts')}
        options={LAYOUTS.map(({ code, description }) => ({ value: code, name: layoutName(code), description: t(description) }))}
        value={layout}
        onChange={setLayout}
      />
      <Button type="submit">{t('Continue')}</Button>
    </form>
  );
};

/** Confirms the layout that was detected. Without one, or if it is another, there are five keys to press and the list. */
export const KeyboardQuestion = ({ detected, onAnswer, onBack }) => {
  const [found, setFound] = useState(detected);
  const [layout, setLayout] = useState('');

  if (found) {
    return (
      <form key="found" className="setup" onSubmit={onSubmit(() => onAnswer(found))}>
        <StepTitle step={2} title={t('Is your keyboard {layout}?', { layout: layoutName(found) })} onBack={onBack} />
        <p className="setup-help">{t('If so, its top row types these letters, from left to right.')}</p>
        <p className="top-row">
          {topRow(found).map((letter) => <kbd key={letter} style={{ backgroundColor: fingerFor(letter, found).color }}>{letter.toUpperCase()}</kbd>)}
        </p>
        {found.startsWith('canada') && <p className="setup-help">{t('It also has an É key, next to the right Shift key.')}</p>}
        <div className="button-row">
          <Button type="submit">{t('Yes')}</Button>
          <Button variant="secondary" onClick={() => setFound(null)}>{t('Choose Another')}</Button>
        </div>
      </form>
    );
  }
  return (
    <form key="list" className="setup" onSubmit={onSubmit(() => onAnswer(layout))}>
      <StepTitle step={2} title={t('Which layout do you type on now?')} onBack={onBack} />
      <p className="setup-help">{t('If the top row of letters starts with Q W E R T Y, choose QWERTY. You keep this keyboard as it is.')}</p>
      <DetectLayout current={layout} onDetect={setLayout} startsTyping={!detected} />
      <Choices
        label={t('Layouts')}
        options={LAYOUTS.map(({ code }) => ({ value: code, name: layoutName(code) }))}
        value={layout}
        onChange={setLayout}
      />
      <Button type="submit">{t('Continue')}</Button>
    </form>
  );
};

export const LanguageQuestion = ({ value, onAnswer, onBack }) => {
  const [language, setLanguage] = useState(value);
  const storiesIn = (code) => STORIES.filter((story) => story.language === code).length;
  return (
    <form className="setup" onSubmit={onSubmit(() => onAnswer(language))}>
      <StepTitle step={2} title={t('Which language do you want to type in?')} onBack={onBack} />
      <p className="setup-help">{t('This is only about what you type. The menus stay in {language}.', { language: languageName(getLanguage(), true) })}</p>
      <Choices
        label={t('Languages')}
        options={LANGUAGES.map(([code]) => ({
          value: code, name: languageName(code), description: t('Lessons, tests, puzzles and {count} stories.', { count: storiesIn(code) }),
        }))}
        value={language}
        onChange={setLanguage}
        isList
      />
      <Button type="submit">{t('Continue')}</Button>
    </form>
  );
};

/** Only for French on a keyboard without É. Answers with the layout to learn, which can be their own. */
export const AccentsQuestion = ({ keyboard, value, onAnswer, onBack, onChangeKeyboard }) => {
  const isQwerty = keyboard === 'qwerty';
  const [layout, setLayout] = useState(hasAccents(value) ? value : isQwerty ? 'canada' : keyboard);
  const own = layoutName(keyboard);
  // French (Canada) first: for most people on QWERTY, it is the one with the least to learn
  const others = LAYOUTS.filter(({ code }) => hasAccents(code)).sort((a, b) => (b.code === 'canada') - (a.code === 'canada'));
  return (
    <form className="setup" onSubmit={onSubmit(() => onAnswer(layout))}>
      <StepTitle step={2} title={t('How do you want to type é, è and ç?')} onBack={onBack} />
      <p className="setup-help">
        {t('Your keyboard: {layout}', { layout: own })} <Button variant="link" onClick={onChangeKeyboard}>{t('Change')}</Button>
      </p>
      <Choices
        label={t('Accents')}
        options={[
          ...others.map(({ code, description }) => ({
            value: code,
            name: t('Learn {layout}', { layout: layoutName(code) }),
            description: isQwerty && code === 'canada' ? t('Suggested. Its letters are where QWERTY has them, and É has its own key.') : t(description),
          })),
          { value: keyboard, name: t('Stay on {layout}', { layout: own }), description: t('Without accents: E counts for É, and C for Ç.') },
        ]}
        value={layout}
        onChange={setLayout}
        isList
      />
      <Button type="submit">{t('Continue')}</Button>
    </form>
  );
};
