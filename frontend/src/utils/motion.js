/** Whether the user asked their device for less movement. App.css covers everything done in CSS. */
export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
