import baseApi from './baseApi';

/** { lessons, completed_lessons, completion_percentage }, for the layout being learned. */
export const getLessons = async () => (await baseApi().get('/lessons/all')).data;
