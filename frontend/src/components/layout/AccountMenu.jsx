import Dropdown from 'react-bootstrap/Dropdown';
import Nav from 'react-bootstrap/Nav';
import { Link } from 'react-router-dom';
import Cookies from 'js-cookie';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCog, faUserCircle, faEnvelope, faUser } from '@fortawesome/free-solid-svg-icons';
import ROUTES from '../../Routes';
import LogoutButton from '../../auth/LogoutButton';

const AccountMenu = () => (
    <Dropdown align="end">
        <Dropdown.Toggle as={Nav.Link} id="user-dropdown" className="me-2" aria-label="Account menu">
            <FontAwesomeIcon icon={faUserCircle} size="lg" />
        </Dropdown.Toggle>
        <Dropdown.Menu>
            <Dropdown.ItemText>
                <FontAwesomeIcon icon={faUser} className="me-2" /> <bdi>{Cookies.get('username')}</bdi>
            </Dropdown.ItemText>
            <Dropdown.ItemText>
                <FontAwesomeIcon icon={faEnvelope} className="me-2" /> {Cookies.get('email')}
            </Dropdown.ItemText>
            <Dropdown.Divider />
            <Dropdown.Item as={Link} to={ROUTES.USER_PROFILE}>
                <FontAwesomeIcon icon={faUserCircle} size="lg" className="me-2" />
                Profile
            </Dropdown.Item>
            <Dropdown.Item as={Link} to={ROUTES.SETTINGS}>
                <FontAwesomeIcon icon={faCog} className="me-2" />
                Settings
            </Dropdown.Item>
            <Dropdown.Divider />
            <div className="d-flex justify-content-center">
                <LogoutButton />
            </div>
        </Dropdown.Menu>
    </Dropdown>
);

export default AccountMenu;
