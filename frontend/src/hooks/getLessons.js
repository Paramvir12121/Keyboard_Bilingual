import baseApi from './baseApi';

/** { lessons, completed_lessons, mastered_lessons, next_id, accuracy_goal, … }, for the layout being learned. */
export const getLessons = async () => (await baseApi().get('/lessons/all')).data;

/** The lesson to go on with. It depends on the placement test, so the server knows it. */
export const nextLesson = ({ lessons, completed_lessons: completed, next_id: id }) =>
  (id === undefined ? lessons.find((lesson) => !completed.includes(lesson.id)) : lessons.find((lesson) => lesson.id === id));

/** { layout, stages: [{ topic, words, next }] }: `next` is where to start for someone who can type the topic. */
export const getPlacementTest = async () => (await baseApi().get('/lessons/placement')).data;
