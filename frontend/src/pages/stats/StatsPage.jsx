import AccuracyGraph from '../../components/graphs/AccuracyGraph';
import TypingSpeedGraph from '../../components/graphs/TypingSpeedGraph';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import { getUserLesonData } from '../../hooks/getUserStats';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import { Link } from 'react-router-dom';
import ROUTES from '../../Routes';

const StatsPage = () => {
    const { fetchSettings } = useFetchSettings(false);
    const { data, error, reload } = useLoad(() => Promise.all([getUserLesonData(), fetchSettings()]));

    if (error) return <LoadError title="We couldn't load your stats" error={error} onRetry={reload} />;
    if (!data) return <Loading />;

    const [userTypingData, settings] = data;
    return (
        <div>
            <h1>Stats</h1>
            {userTypingData.length === 0 ? (
                <>
                    <p>Finish a lesson to see your progress here.</p>
                    <Link to={ROUTES.DASHBOARD} className="btn btn-primary">Choose a Lesson</Link>
                </>
            ) : (
                <>
                    <AccuracyGraph userTypingData={userTypingData} accuracyGoal={settings.accuracy_goal} />
                    <TypingSpeedGraph userTypingData={userTypingData} speedGoal={settings.typing_speed_goal} />
                </>
            )}
        </div>
    );
};

export default StatsPage;
