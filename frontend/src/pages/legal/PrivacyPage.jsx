import LegalPage, { ContactLink } from './LegalPage';
import { COUNTRY, MIN_AGE, OWNER } from './details';

// Keep this true: a new table, cookie or outside service belongs on this page.
const PrivacyPage = () => (
    <LegalPage title="Privacy Policy">
        <p>
            {OWNER} in {COUNTRY} (&ldquo;we&rdquo;) runs Keyboard Bilingual and is responsible for your data.
            In short: we store what the lessons need. There are no ads and no tracking, and we don&rsquo;t sell your data.
        </p>

        <h2>What we store</h2>
        <ul>
            <li><strong>Your account:</strong> email address, username, and when you signed up. Amazon keeps your password in a protected form. We can&rsquo;t read it.</li>
            <li><strong>Your settings:</strong> your keyboard layouts, goals and display choices.</li>
            <li><strong>Your practice:</strong> speed, accuracy, times, the keys you mistyped, and your place in each story. We don&rsquo;t store the text you type.</li>
            <li><strong>Your agreement:</strong> which version of the Terms of Use you accepted, and when.</li>
            <li><strong>Technical records:</strong> like most websites, our servers note requests, including your IP address, to keep the website safe and find errors.</li>
        </ul>

        <h2>Why we use it</h2>
        <p>You agree to this when you create an account. We use your data:</p>
        <ul>
            <li>to give you the account and the lessons you asked for;</li>
            <li>to keep the website safe and working.</li>
        </ul>
        <p>The only emails you get are the codes to confirm your address or reset your password.</p>

        <h2>Who handles it for us</h2>
        <ul>
            <li><strong>Amazon Web Services</strong> handles logins, passwords and those emails.</li>
            <li><strong>Supabase</strong> hosts the database.</li>
            <li><strong>Google Cloud</strong> and <strong>Vercel</strong> run the website.</li>
            <li><strong>Rollbar</strong> receives error reports, which can include your IP address.</li>
        </ul>
        <p>
            <strong>Your data is stored in the United States:</strong> the database and the website are there. While
            it is there, American law applies to it, and courts and authorities there can ask for it. We give your
            data to nobody else, unless the law requires it.
        </p>

        <h2>Cookies</h2>
        <p>
            We only use what the website needs: one cookie keeps you logged in, and three more
            remember that you are logged in, your username and your email address. They end after 30 days or when you
            log out. While you confirm your account or reset your password, others remember your username or email
            address for up to a day.
        </p>

        <h2>How long we keep it</h2>
        <p>
            As long as you have an account. When you delete it on your Profile page, your account, settings and results
            are deleted right away. Technical records and backups can last a little longer.
        </p>

        <h2>Your rights</h2>
        <p>
            You can ask us for a copy of your data, and to correct or delete it. You can also take back your
            agreement by deleting your account. Write to the person in charge of privacy at <ContactLink />. We
            answer within 30 days. If you aren&rsquo;t happy with the answer, you can complain to the{' '}
            <a href="https://www.priv.gc.ca/">Privacy Commissioner of Canada</a> or to the privacy authority where
            you live.
        </p>

        <h2>Children</h2>
        <p>
            The website isn&rsquo;t for children under {MIN_AGE}. If a younger child has an account, write to us and
            we will delete it.
        </p>
    </LegalPage>
);

export default PrivacyPage;
