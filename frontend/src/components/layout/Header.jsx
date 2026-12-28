import { lazy, Suspense, useContext } from 'react';
import Button from 'react-bootstrap/Button';
import { Link } from 'react-router-dom';
import { Context } from "../../App";
import ROUTES from '../../Routes';
import logo from '/logo-small.webp';

const HeaderUnavailable = () => (
    <div className="header-end"><Button onClick={() => window.location.reload()}>Reload Page</Button></div>
);

// Visitors who aren't signed in don't have to download it
const SignedInHeader = lazy(() => import('./SignedInHeader').catch(() => ({ default: HeaderUnavailable })));

const Header = () => {
    const [signedIn] = useContext(Context);

    return (
        <header className="site-header">
            <div className="site-header-inner">
                <Link to={signedIn ? ROUTES.DASHBOARD : ROUTES.HOME} className="brand" aria-label={signedIn ? 'Keyboard Bilingual, Dashboard' : 'Keyboard Bilingual'}>
                    <img src={logo} alt="" width="34" height="34" />
                    {!signedIn && <span>Keyboard Bilingual</span>}
                </Link>
                {signedIn ? (
                    <Suspense fallback={null}>
                        <SignedInHeader />
                    </Suspense>
                ) : (
                    <div className="header-end">
                        <Link to={ROUTES.LOGIN} className="btn btn-secondary">Log In</Link>
                        <Link to={ROUTES.SIGNUP} className="btn btn-primary">Sign Up</Link>
                    </div>
                )}
            </div>
        </header>
    );
};

export default Header;
