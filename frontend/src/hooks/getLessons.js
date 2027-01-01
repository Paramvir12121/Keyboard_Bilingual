import baseApi from './baseApi';

/** An older version of the backend doesn't send `best` and `has_results` yet. */
const withResults = async (lessonData) => {
  const { data: results } = await baseApi().get('/lessons/typingspeed');
  const best = {};
  results.forEach(({ lesson_id: id, score, accuracy }) => {
    best[id] = { speed: Math.max(best[id]?.speed || 0, score), accuracy: Math.max(best[id]?.accuracy || 0, accuracy) };
  });
  return { ...lessonData, best, has_results: results.length > 0 };
};

/**
 * { lessons, completed_lessons, mastered_lessons, next_id, accuracy_goal, best, has_results, … }, for the
 * layout being learned. `best` has the { speed, accuracy } for the ID of each completed lesson.
 */
export const getLessons = async () => {
  const { data } = await baseApi().get('/lessons/all');
  return data.best ? data : withResults(data);
};


/** The lesson to go on with. It depends on the placement test, so the server knows it. */
export const nextLesson = ({ lessons, completed_lessons: completed, next_id: id }) =>
  (id === undefined ? lessons.find((lesson) => !completed.includes(lesson.id)) : lessons.find((lesson) => lesson.id === id));

/** { layout, stages: [{ topic, words, next }] }: `next` is where to start for someone who can type the topic. */
export const getPlacementTest = async () => (await baseApi().get('/lessons/placement')).data;
