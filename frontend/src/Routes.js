const ROUTES = {
    HOME: '/',
    LOGIN: '/login',
    SIGNUP: '/signup',
    TERMS: '/terms',
    PRIVACY: '/privacy',

    USER_PROFILE: '/user-profile',


    CONFIRM_EMAIL: '/confirm-email',
    FORGOT_PASSWORD: '/forgot-password',
    FORGOT_PASSWORD_EMAIL: '/forgot-password-email',
    RESET_PASSWORD_CONFIRM: '/reset-password-confirm',
    DASHBOARD: '/dashboard',
    TYPING: '/typing',
    LESSON_LIST: '/lessonlist',
    SPEED_TEST: '/speedtest',
    SPEED_TEST_PAGE: (id = ':id') =>`/speedtest/${id}`,
    LESSON_PAGE: (id = ':id') => `/lesson/${id}`,  // Use as ROUTES.LESSON_PAGE() or ROUTES.LESSON_PAGE('someId')
    SWITCH_TRAINING: '/switch-training',
    WEAK_KEYS: '/weak-keys',
    STORIES: '/stories',
    STORY_PAGE: (story = ':story') => `/stories/${story}`,
    PUZZLES: '/puzzles',
    TEST1: '/test1',
    SETTINGS: '/settings',
    NOT_FOUND: '*',
    STATS: '/stats',

    // Pages for the intro
    SETUP_PAGE: '/intsetup',
  };
  
  export default ROUTES;
  