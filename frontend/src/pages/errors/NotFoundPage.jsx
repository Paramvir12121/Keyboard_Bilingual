import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { Context } from '../../App';
import ROUTES from '../../Routes';  // Import the routes
import { t } from '../../i18n/language';

const NotFoundPage = () => {
    const [signedIn] = useContext(Context);

    return (
        <div className="message-page">
            <h1>{t('Page Not Found')}</h1>
            <p>{t('There is no page at this address. It may have moved, or the link may be wrong.')}</p>
            <Link to={signedIn ? ROUTES.DASHBOARD : ROUTES.HOME} className="btn btn-primary">
                {signedIn ? t('Go to Your Dashboard') : t('Go to the Home Page')}
            </Link>
        </div>
    );
};

export default NotFoundPage;
