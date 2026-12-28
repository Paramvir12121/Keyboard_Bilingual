import { useRef, useState } from 'react';

/** Like useState for the letters typed so far, plus a ref: phones can send several letters at once. */
const useLetters = () => {
  const now = useRef('');
  const [typed, setTyped] = useState('');
  const change = (letters) => {
    now.current = letters;
    setTyped(letters);
  };
  return [typed, change, now];
};

export default useLetters;
