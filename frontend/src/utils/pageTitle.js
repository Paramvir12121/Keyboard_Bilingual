import { t } from '../i18n/language';

const SITE_NAME = 'Keyboard Bilingual';

/** What the browser tab shows. The landing page has no title of its own. */
export const pageTitle = (title) =>
  title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} - ${t('Master Any Keyboard Layout')}`;
