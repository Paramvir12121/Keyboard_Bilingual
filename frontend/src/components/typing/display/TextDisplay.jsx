import { useRef, useEffect, useState } from 'react';
import { Button, Card } from 'react-bootstrap';
import Icon from '../../common/Icon';
import TypingInput from './TypingInput';
import { keepInView } from './keepInView';
import useCapsLock from '../useCapsLock';
import { t } from '../../../i18n/language';

/** `onTogglePause` is only there where the clock can be stopped. */
const TextDisplay = ({
  displayText, language, cursorIndex, isWrongKey, onType, seconds, size = 'medium', hint, fieldLabel, paused, onTogglePause, limit, showsClock = true,
}) => {
  const capsLock = useCapsLock();
  const textRef = useRef(null);
  const [cursorPosition, setCursorPosition] = useState({ left: 0, top: 0 });
  const [cursorWidth, setCursorWidth] = useState(0);

  useEffect(() => {
    const placeCursor = () => {
      // The text can be gone already when the observer reports a new size
      const currentSpan = textRef.current?.querySelectorAll('.character')[cursorIndex];
      if (currentSpan) {
        const {
          offsetLeft: left,
          offsetTop: top,
          offsetWidth: width,
          offsetHeight: height,
        } = currentSpan;
        setCursorPosition({ left, top: top + height });
        setCursorWidth(width);
      }
    };
    placeCursor();
    // The lines break elsewhere after the window or the text size changes
    const observer = new ResizeObserver(placeCursor);
    observer.observe(textRef.current);
    return () => observer.disconnect();
  }, [cursorIndex, displayText]);

  // On every new line, and when a phone opens its keyboard. Not before the first letter:
  // the title and the description come first.
  const started = cursorIndex > 0;
  const { top: line } = cursorPosition;
  useEffect(() => {
    const showCursor = () => {
      const isTyping = started || textRef.current?.parentElement.contains(document.activeElement);
      const letter = textRef.current?.querySelector('.current-character');
      if (isTyping && letter) keepInView(letter);
    };
    showCursor();
    window.visualViewport?.addEventListener('resize', showCursor);
    return () => window.visualViewport?.removeEventListener('resize', showCursor);
  }, [started, line]);

  const handlePauseButton = () => {
    onTogglePause();
    // So that a phone opens its keyboard again
    if (paused) textRef.current.parentElement.querySelector('.typing-input').focus();
  };

  let charIndex = 0; // Keeps track of the global character index

  // Each word keeps the space after it, so that a new line never starts with a space
  const renderedText = (displayText.match(/\S+\s*/g) || []).map((word, idx) => (
    <span key={`word-${idx}`} className="word">
      {word.split('').map((char) => {
        const index = charIndex++;
        return (
          <span
            key={`char-${index}`}
            className={`character ${
              index === cursorIndex
                ? isWrongKey
                  ? 'current-character wrong'
                  : 'current-character'
                : index < cursorIndex ? 'typed' : ''
            }`}
          >
            {char === ' ' ? '\u00A0' : char}
          </span>
        );
      })}
    </span>
  ));

  return (
    <Card className={`text-display-card text-size-${size} ${paused ? 'paused' : ''}`}>
      <Card.Body>
        <div style={{ position: 'relative' }}>
          {/* Screen readers get whole words instead of one piece per letter */}
          <p className="visually-hidden" lang={language}>{displayText}</p>
          <div ref={textRef} lang={language} style={{ display: 'flex', flexWrap: 'wrap' }} aria-hidden="true">
            {renderedText}
          </div>
          <div
            className={`cursor ${isWrongKey ? 'wrong' : ''}`}
            style={{ transform: `translate(${cursorPosition.left}px, ${cursorPosition.top}px)`, width: cursorWidth }}
          ></div>
          <TypingInput onType={onType} label={fieldLabel} />
        </div>
        {/* The time takes the place of the hint, which stays, unseen, so that nothing moves */}
        <div className="typing-hint">
          <p style={{ visibility: started && showsClock ? 'hidden' : 'visible' }}>
            {hint || (
              <>
                <span className="touch-only">{t('Tap the text to open your keyboard.')} </span>
                {t('The clock starts with your first letter.')}
              </>
            )}
          </p>
          {started && showsClock && limit && <p>{t('Time left: {seconds} sec', { seconds: Math.max(0, limit - seconds) })}</p>}
          {started && showsClock && !limit && <p>{t(paused ? 'Paused at {seconds} sec. Type on or press Play.' : 'Time: {seconds} sec', { seconds })}</p>}
          <p className={`caps-lock ${capsLock ? 'on' : ''}`} role="status">{capsLock ? t('Caps Lock is on') : t('Caps Lock is off')}</p>
          {onTogglePause && (
            <Button
              variant="secondary"
              className="pause-button"
              title={`${paused ? t('Play') : t('Pause')} (Esc)`}
              style={{ visibility: started ? 'visible' : 'hidden' }}
              onClick={handlePauseButton}
            >
              <Icon name={paused ? 'play' : 'pause'} /> {paused ? t('Play') : t('Pause')}
            </Button>
          )}
        </div>
      </Card.Body>
    </Card>
  );
};

export default TextDisplay;
