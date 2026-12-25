import LessonList from '../lessons/LessonList';
import ROUTES from '../../Routes';  // Import the routes

const SpeedTestList = ({ id, title, description }) => (
    <LessonList id={id} title={title} description={description} to={ROUTES.SPEED_TEST_PAGE(id)} heading="h2" />
);

export default SpeedTestList;
