import { prefersReducedMotion } from '../../../utils/motion';

/**
 * Scrolls until `letter` and the line after it can be seen. A phone's keyboard covers the lower
 * part of the page, and only visualViewport knows how much is left.
 */
export const keepInView = (letter) => {
  const { top, bottom } = letter.getBoundingClientRect();
  const lineHeight = bottom - top;
  const { offsetTop, height } = window.visualViewport || { offsetTop: 0, height: window.innerHeight };
  const hiddenBelow = bottom + 1.5 * lineHeight - (offsetTop + height);
  const hiddenAbove = offsetTop + 0.5 * lineHeight - top;
  const distance = hiddenBelow > 0 ? hiddenBelow : Math.min(0, -hiddenAbove);
  if (distance) window.scrollBy({ top: distance, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
};
