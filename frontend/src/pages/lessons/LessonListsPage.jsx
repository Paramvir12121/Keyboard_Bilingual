import LessonLists from './LessonLists';
import LoadError from '../../components/common/LoadError';
import Loading from '../../components/common/Loading';
import { getLessons } from '../../hooks/getLessons';
import useLoad from '../../hooks/useLoad';
import { t } from '../../i18n/language';

const LessonListsPage = () => {
    const { data, error, reload } = useLoad(getLessons);

    if (error) return <LoadError title={t("We couldn't load your lessons")} error={error} onRetry={reload} />;
    if (!data) return <Loading />;

    return (
        <>
            <h1>{t('Lessons')}</h1>
            <LessonLists lessonData={data} />
        </>
    );
};

export default LessonListsPage;
