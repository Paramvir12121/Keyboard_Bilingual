import { CONTACT_EMAIL, TERMS_VERSION } from './details';

const updated = new Date(`${TERMS_VERSION}T12:00:00`).toLocaleDateString('en-US', { dateStyle: 'long' });

export const ContactLink = () => <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

const LegalPage = ({ title, children }) => (
    <article className="narrow-page legal-page">
        <h1>{title}</h1>
        <p className="updated">Last changed on <time dateTime={TERMS_VERSION}>{updated}</time></p>
        {children}
    </article>
);

export default LegalPage;
