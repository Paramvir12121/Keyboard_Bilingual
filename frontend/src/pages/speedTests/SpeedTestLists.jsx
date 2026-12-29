import SpeedTestList from './SpeedTestList';
import { getLessons } from '../../hooks/getLessons';
import useLoad from '../../hooks/useLoad';
import LoadError from '../../components/common/LoadError';
import Loading from '../../components/common/Loading';
import { t } from '../../i18n/language';

const SpeedTestLists = () => {
    const { data: speedTests, error, reload } = useLoad(async () => {
        const { lessons } = await getLessons();
        return lessons.filter((lesson) => lesson.topic === 'Speed Test');
    });

    if (error) return <LoadError title={t("We couldn't load the speed tests")} error={error} onRetry={reload} />;
    if (!speedTests) return <Loading />;

    return (
        <>
            <h1>{t('Speed Tests')}</h1>
            {speedTests.length === 0 && <p>{t('There are no speed tests yet.')}</p>}
            <div className="lesson-grid">
                {speedTests.map(({ id, title, description }) => (
                    <SpeedTestList key={id} id={id} title={title} description={description} />
                ))}
            </div>
        </>
    );
};

export default SpeedTestLists;
