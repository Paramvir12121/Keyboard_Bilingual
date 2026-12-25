import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { Context } from '../../App';
import ROUTES from '../../Routes';  // Import the routes

const NotFoundPage = () => {
    const [signedIn] = useContext(Context);

    return (
        <div className="message-page">
            <h1>Page Not Found</h1>
            <p>There is no page at this address. It may have moved, or the link may be wrong.</p>
            <Link to={signedIn ? ROUTES.DASHBOARD : ROUTES.HOME} className="btn btn-primary">
                {signedIn ? 'Go to Your Dashboard' : 'Go to the Home Page'}
            </Link>
        </div>
    );
};

export default NotFoundPage;
