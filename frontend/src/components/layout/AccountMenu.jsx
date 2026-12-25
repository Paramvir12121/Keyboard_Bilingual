import Dropdown from 'react-bootstrap/Dropdown';
import Nav from 'react-bootstrap/Nav';
import { Link } from 'react-router-dom';
import Cookies from 'js-cookie';
import Icon from '../common/Icon';
import ROUTES from '../../Routes';
import LogoutButton from '../../auth/LogoutButton';

const AccountMenu = () => (
    <Dropdown align="end">
        <Dropdown.Toggle as={Nav.Link} id="user-dropdown" className="me-2" aria-label="Account menu">
            <Icon name="account" className="icon-large" />
        </Dropdown.Toggle>
        <Dropdown.Menu>
            <Dropdown.ItemText>
                <Icon name="user" className="me-2" /> <bdi>{Cookies.get('username')}</bdi>
            </Dropdown.ItemText>
            <Dropdown.ItemText>
                <Icon name="email" className="me-2" /> {Cookies.get('email')}
            </Dropdown.ItemText>
            <Dropdown.Divider />
            <Dropdown.Item as={Link} to={ROUTES.USER_PROFILE}>
                <Icon name="account" className="me-2" />
                Profile
            </Dropdown.Item>
            <Dropdown.Item as={Link} to={ROUTES.SETTINGS}>
                <Icon name="settings" className="me-2" />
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
