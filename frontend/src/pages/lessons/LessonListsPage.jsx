import LessonLists from './LessonLists';
import LoadError from '../../components/common/LoadError';
import Loading from '../../components/common/Loading';
import { getLessons } from '../../hooks/getLessons';
import { getUserLesonData } from '../../hooks/getUserStats';
import useLoad from '../../hooks/useLoad';
import { t } from '../../i18n/language';

const load = () => Promise.all([
    getLessons(),
    getUserLesonData().catch((error) => {
        console.error('Error fetching typing data:', error); // only the scores are missing
        return [];
    }),
]);

const LessonListsPage = () => {
    const { data, error, reload } = useLoad(load);

    if (error) return <LoadError title={t("We couldn't load your lessons")} error={error} onRetry={reload} />;
    if (!data) return <Loading />;

    const [lessonData, userTypingData] = data;
    return (
        <>
            <h1>{t('Lessons')}</h1>
            <LessonLists lessonData={lessonData} userTypingData={userTypingData} />
        </>
    );
};

export default LessonListsPage;
