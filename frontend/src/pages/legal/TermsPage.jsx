import { Link } from 'react-router-dom';
import ROUTES from '../../Routes';
import LegalPage, { ContactLink } from './LegalPage';
import { COUNTRY, MIN_AGE, OWNER } from './details';

const TermsPage = () => (
    <LegalPage title="Terms of Use">
        <p>
            These terms are an agreement between you and {OWNER} (&ldquo;we&rdquo;), who runs Keyboard Bilingual.
            You accept them when you create an account.
        </p>

        <h2>What you get</h2>
        <p>
            Keyboard Bilingual teaches keyboard layouts. It is free, and there is nothing to buy. It is a test
            website at the moment, so parts of it can change, stop working or disappear.
        </p>

        <h2>Your account</h2>
        <ul>
            <li>
                You have to be at least {MIN_AGE} years old. In some countries you also need a parent&rsquo;s
                permission when you are under 16.
            </li>
            <li>Use an email address that belongs to you, and keep your password to yourself.</li>
            <li>You can delete your account at any time on your Profile page.</li>
        </ul>

        <h2>What isn&rsquo;t allowed</h2>
        <ul>
            <li>Trying to get into other people&rsquo;s accounts or data.</li>
            <li>Attacking or overloading the website, or creating accounts automatically.</li>
            <li>Using the website for anything illegal.</li>
        </ul>
        <p>We can close an account that breaks these rules.</p>

        <h2>Who owns what</h2>
        <p>
            The website and its lessons belong to us, and you may use them to practice. The stories are old books
            that are out of copyright in the United States. Your typing results are yours.
        </p>

        <h2>What we can&rsquo;t promise</h2>
        <p>
            We offer the website as it is. We don&rsquo;t promise that it always works, that it has no mistakes, that
            your progress is never lost, or that you reach a certain typing speed. As far as the law allows, we
            aren&rsquo;t responsible for losses that come from using it or from not being able to use it.
        </p>
        <p>Nothing here takes away rights that the law gives you and that can&rsquo;t be given up.</p>

        <h2>Changes and ending</h2>
        <p>
            We can change these terms or close the website. The date at the top shows the last change. If you
            don&rsquo;t agree with a change, you can delete your account.
        </p>

        <h2>Which law applies</h2>
        <p>
            The laws of {COUNTRY} and of the province where we are apply. If you use the website as a consumer, you also keep the protection of the
            laws where you live.
        </p>

        <h2>Questions</h2>
        <p>
            Write to <ContactLink />. The <Link to={ROUTES.PRIVACY}>Privacy Policy</Link> says how we use your data.
        </p>
    </LegalPage>
);

export default TermsPage;
