import { useEffect, useId, useRef } from 'react';
import Button from 'react-bootstrap/Button';
import { t } from '../../i18n/language';

const STEPS = 4; // the goal, questions about it, the test, and where to start

/** The top of a screen of the setup: how far it is, the way back and the heading, which gets the focus. */
export const StepTitle = ({ step, title, onBack, focus = true }) => {
  const headingRef = useRef(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the screen opens
  useEffect(() => { if (focus) headingRef.current.focus(); }, []);
  return (
    <>
      <div className="setup-top">
        <span>{t('Step {number} of {total}', { number: step, total: STEPS })}</span>
        {onBack && <Button variant="secondary" size="sm" onClick={onBack}>{t('Back')}</Button>}
      </div>
      <h1 ref={headingRef} tabIndex={-1}>{title}</h1>
    </>
  );
};

/** One answer out of a few. `options` holds { value, name, description }. */
export const Choices = ({ label, options, value, onChange, isList = false }) => {
  const name = useId();
  return (
    <fieldset className={`layout-choices ${isList ? 'choice-list' : ''}`}>
      <legend className="visually-hidden">{label}</legend>
      {options.map((option) => (
        <label key={option.value} className={`layout-choice ${value === option.value ? 'selected' : ''}`}>
          <span className="layout-choice-name">
            <input type="radio" name={name} value={option.value} checked={value === option.value} required onChange={() => onChange(option.value)} />
            {option.name}
          </span>
          {option.description && <span>{option.description}</span>}
        </label>
      ))}
    </fieldset>
  );
};
