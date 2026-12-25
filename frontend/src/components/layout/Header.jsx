import { lazy, Suspense, useContext } from 'react';
import Button from 'react-bootstrap/Button';
import Container from 'react-bootstrap/Container';
import Nav from 'react-bootstrap/Nav';
import Navbar from 'react-bootstrap/Navbar';
import { useNavigate, Link } from 'react-router-dom';
import { Context } from "../../App";
import ROUTES from '../../Routes';
import logo from '/logo-small.webp';

const MenuUnavailable = () => <Button onClick={() => window.location.reload()}>Reload Page</Button>;

// Visitors who aren't signed in don't have to download it
const AccountMenu = lazy(() => import('./AccountMenu').catch(() => ({ default: MenuUnavailable })));

const Header = () => {
    const [signedIn] = useContext(Context);
    const navigate = useNavigate();

    return (
        <Navbar expand="sm" className="mb-3 shadow-sm">
            <Container fluid className="d-flex align-items-center">
                <Navbar.Brand as={Link} to={signedIn ? ROUTES.DASHBOARD : ROUTES.HOME}>
                    <img src={logo} alt="Keyboard Bilingual" width="45" height="45" />
                </Navbar.Brand>
                <Nav className="ms-auto d-flex align-items-center">
                    {signedIn ? (
                        <Suspense fallback={null}>
                            <AccountMenu />
                        </Suspense>
                    ) : (
                        <div className="d-flex">
                            <Button
                                variant="secondary"
                                className="me-2"
                                onClick={() => navigate(ROUTES.LOGIN)}
                            >
                                Log In
                            </Button>
                            <Button
                                variant="primary"
                                onClick={() => navigate(ROUTES.SIGNUP)}
                            >
                                Sign Up
                            </Button>
                        </div>
                    )}
                </Nav>
            </Container>
        </Navbar>
    );
};

export default Header;
