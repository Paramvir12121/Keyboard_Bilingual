import { Link, useLocation } from 'react-router-dom';
import AccountMenu from './AccountMenu';
import LayoutStatus from './LayoutStatus';
import { PAGES, currentOf } from './navigation';
import { t } from '../../i18n/language';

/** Everything next to the logo, for users who are signed in. */
const SignedInHeader = () => {
  const { pathname } = useLocation();

  return (
    <>
      <nav className="header-pages" aria-label={t('Main')}>
        {PAGES.map((page) => (
          <Link key={page.to} to={page.to} aria-current={currentOf(page, pathname)}>{t(page.name)}</Link>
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
