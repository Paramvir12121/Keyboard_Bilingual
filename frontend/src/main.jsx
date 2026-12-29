import ReactDOM from 'react-dom/client';
import './fonts.css';
import './index.css';
import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";
// Bootstrap import
import 'bootstrap/dist/css/bootstrap.min.css';

import { App } from "./App";
import ProtectedRoute from './auth/ProtectedRoutes';
import Loading from './components/common/Loading';
import ErrorPage from './pages/errors/ErrorPage';
import NotFoundPage from './pages/errors/NotFoundPage';
import LandingPage from './pages/introPages/LandingPage';
import ROUTES from "./Routes";  // Import the routes
import { legalReady } from './pages/legal/details';
import { startLanguage, useLanguage } from './i18n/language';

/**
 * A page that is only downloaded when someone opens it. App.jsx shows the title in the browser tab,
 * and TestNotice above the header for `testNotice`.
 */
const page = (path, title, load, { testNotice } = {}) => ({
  path,
  handle: { title, testNotice },
  lazy: async () => ({ Component: (await load()).default }),
  hydrateFallbackElement: <Loading />,
});

const router = createBrowserRouter([
  {
    path: ROUTES.HOME,
    element: <App />,
    errorElement: <ErrorPage />,
    children: [
      {
        // Inside App, so that the header stays when a page fails
        errorElement: <ErrorPage />,
        children: [
          { index: true, element: <LandingPage />, handle: { testNotice: true } },
          page(ROUTES.LOGIN, 'Log In', () => import('./auth/Login')),
          page(ROUTES.CONFIRM_EMAIL, 'Confirm Your Email', () => import('./auth/misc/ConfirmEmail')),
          page(ROUTES.SIGNUP, 'Sign Up', () => import('./auth/Singup'), { testNotice: true }),
          ...(legalReady ? [
            page(ROUTES.TERMS, 'Terms of Use', () => import('./pages/legal/TermsPage')),
            page(ROUTES.PRIVACY, 'Privacy Policy', () => import('./pages/legal/PrivacyPage')),
          ] : []),
          page(ROUTES.FORGOT_PASSWORD, 'Reset Your Password', () => import('./auth/resetPassword/ForgotPassoword')),
          page(ROUTES.FORGOT_PASSWORD_EMAIL, 'Reset Your Password', () => import('./auth/resetPassword/ForgotPasswordEmail')),
          page(ROUTES.RESET_PASSWORD_CONFIRM, 'Set a New Password', () => import('./auth/resetPassword/ResetPasswordConfirm')),
          {
            element: <ProtectedRoute />,
            children: [
              page(ROUTES.DASHBOARD, 'Dashboard', () => import('./pages/dashboard/Dashboard')),
              page(ROUTES.USER_PROFILE, 'Profile', () => import('./pages/profile/UserProfile')),
              page(ROUTES.LESSON_LIST, 'Lessons', () => import('./pages/lessons/LessonListsPage')),
              page(ROUTES.LESSON_PAGE(), 'Lesson', () => import('./pages/lessons/LessonPage')),
              page(ROUTES.SPEED_TEST, 'Speed Tests', () => import('./pages/speedTests/SpeedTestListsPage')),
              page(ROUTES.SPEED_TEST_PAGE(), 'Speed Test', () => import('./pages/speedTests/SpeedTestPage')),
              page(ROUTES.SWITCH_TRAINING, 'Switch Training', () => import('./pages/practice/SwitchTrainingPage')),
              page(ROUTES.WEAK_KEYS, 'Weak Keys', () => import('./pages/practice/WeakKeysPage')),
              page(ROUTES.STORIES, 'Stories', () => import('./pages/stories/StoriesPage')),
              page(ROUTES.STORY_PAGE(), 'Story', () => import('./pages/stories/StoryPage')),
              page(ROUTES.PUZZLES, 'Word Puzzles', () => import('./pages/puzzles/PuzzlesPage')),
              page(ROUTES.TEST1, 'Test', () => import('./testComponents/Test1')),
              page(ROUTES.SETTINGS, 'Settings', () => import('./pages/settings/Settings')),
              { path: ROUTES.STATS, element: <Navigate to={ROUTES.DASHBOARD} replace /> }, // a page of its own before
              page(ROUTES.SETUP_PAGE, 'Set Up Your Keyboard Layouts', () => import('./pages/introPages/SetupPage')),
              // Add other protected routes here
            ],
          },
          { path: ROUTES.NOT_FOUND, element: <NotFoundPage />, handle: { title: 'Page Not Found' } },
        ],
      },
    ],
  },
]);

// In another language, everything is built anew: the words aren't state that React knows of
const Website = () => <RouterProvider key={useLanguage()} router={router} />;

startLanguage().finally(() => ReactDOM.createRoot(document.getElementById('root')).render(<Website />));
