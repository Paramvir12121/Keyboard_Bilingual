import { useState } from 'react';
import { flushSync } from 'react-dom';

/**
 * Error messages by field name. `showErrors(form, errors)` shows them, puts the cursor into the
 * first wrong field and returns whether there was one. List the errors in the order of the form.
 */
const useFormErrors = () => {
  const [formErrors, setFormErrors] = useState({});

  const showErrors = (form, errors) => {
    // flushSync: the message has to be there when the field gets the focus, to be read out with it
    flushSync(() => setFormErrors(errors));
    const [firstWrongField] = Object.keys(errors);
    if (firstWrongField) form.elements[firstWrongField].focus();
    return !!firstWrongField;
  };

  return [formErrors, showErrors];
};

export default useFormErrors;
