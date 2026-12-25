import { useEffect, useState } from 'react';
import { Alert } from 'react-bootstrap';
import AccuracyGraph from '../../components/graphs/AccuracyGraph';
import TypingSpeedGraph from '../../components/graphs/TypingSpeedGraph';
import Loading from '../../components/common/Loading';
import { getUserLesonData } from '../../hooks/getUserStats';
import useFetchSettings from '../../hooks/useFetchSettings';

const StatsPage = () => {
    const { fetchSettings } = useFetchSettings(false);
    const [loaded, setLoaded] = useState(null);
    const [loadFailed, setLoadFailed] = useState(false);

    useEffect(() => {
        Promise.all([getUserLesonData(), fetchSettings()])
            .then(([userTypingData, settings]) => setLoaded({ userTypingData, settings }))
            .catch((error) => {
                console.error('Error fetching typing data:', error);
                setLoadFailed(true);
            });
    }, []);

    if (loadFailed) {
        return <Alert variant="danger" className="m-4">We couldn&apos;t load your stats. Please refresh the page.</Alert>;
    }
    if (!loaded) return <Loading />;

    const { userTypingData, settings } = loaded;
    return (
        <div>
            <h1>Stats</h1>
            {userTypingData.length === 0 ? (
                <p>Finish a lesson to see your progress here.</p>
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
