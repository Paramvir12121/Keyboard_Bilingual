import SingleKeyboard from './SingleKeyboard';
import { layoutName } from './keyboardLayouts';

/** The keyboard below something to type, with what its letters and colors mean. */
const KeyboardWithLegend = ({ settings, layout, ...keyboard }) => {
  const own = settings.keyboard_layout;
  const showOwn = own !== layout && settings.show_own_letters !== false;

  return (
    <div className="keyboard-container">
      <SingleKeyboard {...keyboard} userKeyboardLayout={showOwn ? own : layout} userLearningLayout={layout} />
      <p className="keyboard-legend">
        {showOwn && `Large letters: ${layoutName(layout)}. Small letters: your ${layoutName(own)} keyboard. `}
        Each color is one finger.
      </p>
    </div>
  );
};

export default KeyboardWithLegend;
