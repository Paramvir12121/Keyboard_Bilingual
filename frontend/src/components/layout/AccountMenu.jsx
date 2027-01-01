import Dropdown from 'react-bootstrap/Dropdown';
import Nav from 'react-bootstrap/Nav';
import { Link, useLocation } from 'react-router-dom';
import Cookies from 'js-cookie';
import Icon from '../common/Icon';
import ROUTES from '../../Routes';
import { PAGES, currentOf } from './navigation';
import LogoutButton from '../../auth/LogoutButton';
import { t } from '../../i18n/language';

const AccountMenu = () => {
    const { pathname } = useLocation();

    return (
        <Dropdown align="end">
            <Dropdown.Toggle as={Nav.Link} id="user-dropdown" aria-label={t('Account menu')}>
                <Icon name="account" className="icon-large" />
            </Dropdown.Toggle>
            <Dropdown.Menu>
                <Dropdown.ItemText>
                    <Icon name="user" className="me-2" /><bdi>{Cookies.get('username')}</bdi>
                </Dropdown.ItemText>
                <Dropdown.ItemText>
                    <Icon name="email" className="me-2" />{Cookies.get('email')}
                </Dropdown.ItemText>
                <Dropdown.Divider />
                {/* Where the header has no room for them */}
                <div className="menu-pages">
                    {PAGES.map((page) => (
                        <Dropdown.Item key={page.to} as={Link} to={page.to} aria-current={currentOf(page, pathname)}>{t(page.name)}</Dropdown.Item>
                    ))}
                    <Dropdown.Divider />
                </div>
                <Dropdown.Item as={Link} to={ROUTES.USER_PROFILE}>
                    <Icon name="account" className="me-2" />
                    {t('Profile')}
                </Dropdown.Item>
                <Dropdown.Item as={Link} to={ROUTES.SETTINGS}>
                    <Icon name="settings" className="me-2" />
                    {t('Settings')}
                </Dropdown.Item>
                <Dropdown.Divider />
                <div className="d-flex justify-content-center">
                    <LogoutButton />
                </div>
            </Dropdown.Menu>
        </Dropdown>
    );
};

export default AccountMenu;
