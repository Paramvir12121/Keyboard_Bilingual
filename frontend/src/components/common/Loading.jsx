import { t } from '../../i18n/language';
const Loading = () => (
    <div className="loader-container" role="status">
        <div className="loader"><span /><span /><span /></div>
        <span className="visually-hidden">{t('Loading...')}</span>
    </div>
);

export default Loading;
