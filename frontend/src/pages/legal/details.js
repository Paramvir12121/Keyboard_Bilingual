// What the Terms of Use and the Privacy Policy say about who runs this website.
// Until all three are filled in, both pages, their links and the checkbox at signup stay hidden.
export const OWNER = 'Innov Softwares Workshop'; // a person or a company
export const COUNTRY = 'Canada'; // where the owner is
export const CONTACT_EMAIL = ''; // everyone can see it

/** The date of the last change to either page. Signup saves it as the version that was accepted. */
export const TERMS_VERSION = '2026-12-29';
// Below this, Quebec asks for a parent's consent. The US and the rest of Canada draw the line at 13.
export const MIN_AGE = 14;

export const legalReady = Boolean(OWNER && COUNTRY && CONTACT_EMAIL);
