import { Link } from 'react-router-dom';
import ROUTES from '../../Routes';
import { OWNER, legalReady } from '../../pages/legal/details';

const Footer = () => {
    const currentYear = new Date().getFullYear();

    return (
        <footer>
            {legalReady && (
                <nav aria-label="Legal">
                    <Link to={ROUTES.TERMS}>Terms of Use</Link>
                    <Link to={ROUTES.PRIVACY}>Privacy Policy</Link>
                </nav>
            )}
            <p>&copy;{currentYear} {OWNER}. All rights reserved.</p>
        </footer>
    );
};

export default Footer;
