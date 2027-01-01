import { t } from '../../i18n/language';
/** Shown on the routes in main.jsx that have `testNotice`, until the website is ready for users. */
const TestNotice = () => (
  <aside className="test-notice" aria-label={t('Notice')}>
    <p>{t("This is a test website, not a commercial product. Please don't sign up yet.")}</p>
  </aside>
);

export default TestNotice;
