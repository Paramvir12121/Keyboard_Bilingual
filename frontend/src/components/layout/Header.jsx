import { lazy, Suspense, useContext } from 'react';
import Button from 'react-bootstrap/Button';
import { Link } from 'react-router-dom';
import { Context } from "../../App";
import ROUTES from '../../Routes';
import logo from '/logo.svg';
import { LANGUAGES, chooseLanguage, getLanguage, t } from '../../i18n/language';

const HeaderUnavailable = () => (
    <div className="header-end"><Button onClick={() => window.location.reload()}>{t('Reload Page')}</Button></div>
);

// Visitors who aren't signed in don't have to download it
const SignedInHeader = lazy(() => import('./SignedInHeader').catch(() => ({ default: HeaderUnavailable })));

const Header = () => {
    const [signedIn] = useContext(Context);
    const language = getLanguage();

    return (
        <header className="site-header">
            <div className="site-header-inner">
                <Link to={signedIn ? ROUTES.DASHBOARD : ROUTES.HOME} className="brand" aria-label={signedIn ? t('Keyboard Bilingual, Dashboard') : 'Keyboard Bilingual'}>
                    <img src={logo} alt="" width="34" height="34" />
                    {!signedIn && <span>Keyboard Bilingual</span>}
                </Link>
                {signedIn ? (
                    <Suspense fallback={null}>
                        <SignedInHeader />
                    </Suspense>
                ) : (
                    <div className="header-end">
                        {LANGUAGES.filter(([code]) => code !== language).map(([code, name]) => (
                            <button key={code} type="button" className="language-link" lang={code} aria-label={name} onClick={() => chooseLanguage(code)}><span>{name}</span></button>
                        ))}
                        <Link to={ROUTES.LOGIN} className="btn btn-secondary">{t('Log In')}</Link>
                        <Link to={ROUTES.SIGNUP} className="btn btn-primary">{t('Sign Up')}</Link>
                    </div>
                )}
            </div>
        </header>
    );
};

export default Header;
