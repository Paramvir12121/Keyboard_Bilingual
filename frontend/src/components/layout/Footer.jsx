import { Link } from 'react-router-dom';
import ROUTES from '../../Routes';
import { OWNER, legalReady } from '../../pages/legal/details';
import { t } from '../../i18n/language';

const Footer = () => {
    const currentYear = new Date().getFullYear();

    return (
        <footer>
            {legalReady && (
                <nav aria-label={t('Legal')}>
                    <Link to={ROUTES.TERMS}>{t('Terms of Use')}</Link>
                    <Link to={ROUTES.PRIVACY}>{t('Privacy Policy')}</Link>
                </nav>
            )}
            <p>{t('©{currentYear} {OWNER}. All rights reserved.', { currentYear, OWNER })}</p>
        </footer>
    );
};

export default Footer;
