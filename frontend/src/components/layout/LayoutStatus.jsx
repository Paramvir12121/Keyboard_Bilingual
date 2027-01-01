import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import useFetchSettings from '../../hooks/useFetchSettings';
import { hasSettings, useLatestSettings } from '../../hooks/settingsStore';
import ROUTES from '../../Routes';
import { labelOf, layoutName } from '../keyboard/keyboardLayouts';
import { FULL } from '../keyboard/keyboardShape';
import { goalOf, typingLanguage } from '../../hooks/goal';
import { languageName, t, wpm } from '../../i18n/language';

// Where the eight fingers rest
const RESTING = ['keyA', 'keyS', 'keyD', 'keyF', 'keyJ', 'keyK', 'keyL', 'keySemicolon']
  .map((id) => FULL.keys.find((key) => key.id === id));

/** The layout being learned with its resting keys, the user's own keyboard, and the goal. */
const LayoutStatus = () => {
  const { fetchSettings } = useFetchSettings(false);
  const settings = useLatestSettings();

  useEffect(() => {
    // Most pages load them anyway. Without them, the header only leaves this part out.
    if (!hasSettings()) fetchSettings().catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only once
  }, []);

  if (!settings) return null;
  const { user_learning_layout: learning, keyboard_layout: own, typing_speed_goal: goal } = settings;
  const isLanguage = goalOf(settings) === 'language';

  return (
    <Link to={ROUTES.SETTINGS} className="layout-status" title={t('Change in Settings')}>
      <span className="resting-keys" aria-hidden="true">
        {RESTING.map(({ id, finger }) => (
          <span key={id} style={{ backgroundColor: `var(--finger-${finger})` }}>{labelOf(id, learning)}</span>
        ))}
      </span>
      <span>
        <span className="visually-hidden">{t('Learning')} </span>
        <strong>{isLanguage ? languageName(typingLanguage(settings)) : layoutName(learning)}</strong>
        {(isLanguage || own !== learning) && <span className="own-keyboard">{' '}{t('on {layout}', { layout: layoutName(isLanguage ? learning : own) })}</span>}
      </span>
      <span className="header-goal">{t('Goal: {goal}', { goal: wpm(goal) })}</span>
      <span className="visually-hidden">{t('. Change in Settings')}</span>
    </Link>
  );
};

export default LayoutStatus;
