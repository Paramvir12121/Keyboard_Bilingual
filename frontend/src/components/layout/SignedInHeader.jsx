import { Link, useLocation } from 'react-router-dom';
import AccountMenu from './AccountMenu';
import LayoutStatus from './LayoutStatus';
import { PAGES, currentOf } from './navigation';

/** Everything next to the logo, for users who are signed in. */
const SignedInHeader = () => {
  const { pathname } = useLocation();

  return (
    <>
      <nav className="header-pages" aria-label="Main">
        {PAGES.map((page) => (
          <Link key={page.to} to={page.to} aria-current={currentOf(page, pathname)}>{page.name}</Link>
        ))}
      </nav>
      <div className="header-end">
        <LayoutStatus />
        <AccountMenu />
      </div>
    </>
  );
};

export default SignedInHeader;
