import SingleKeyboard from './SingleKeyboard';
import { layoutName } from './keyboardLayouts';
import useCapsLock from '../typing/useCapsLock';
import { t } from '../../i18n/language';

/** The keyboard below something to type, with what its letters and colors mean. */
const KeyboardWithLegend = ({ settings, layout, ...keyboard }) => {
  const capsLock = useCapsLock();
  const own = settings.keyboard_layout;
  const showOwn = own !== layout && settings.show_own_letters !== false;

  return (
    <div className="keyboard-container">
      <SingleKeyboard {...keyboard} capsLock={capsLock} userKeyboardLayout={showOwn ? own : layout} userLearningLayout={layout} />
      <p className="keyboard-legend">
        {showOwn && `${t('Large letters: {layout}. Small letters: your {own} keyboard.', { layout: layoutName(layout), own: layoutName(own) })} `}
        {t('Each color is one finger.')}
      </p>
    </div>
  );
};

export default KeyboardWithLegend;
