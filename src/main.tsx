import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Navigate, Outlet, RouterProvider, createBrowserRouter } from 'react-router-dom';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import './styles/tokens.css';
import './styles/global.css';
import { AppShell } from './components/AppShell';
import { ToastProvider } from './components/ui';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { CoursesPage } from './pages/courses/CoursesPage';
import { CourseHomePage } from './pages/course-home/CourseHomePage';
import { LessonPage } from './pages/lesson/LessonPage';
import { QuizPage } from './pages/quiz/QuizPage';
import { QuizResultPage } from './pages/quiz/QuizResultPage';
import { AssignmentPage } from './pages/assignment/AssignmentPage';
import { AssignmentsPage } from './pages/assignments/AssignmentsPage';
import { CalendarPage } from './pages/calendar/CalendarPage';
import { ProgressPage } from './pages/progress/ProgressPage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { RequireAuth, RedirectIfSignedIn } from './pages/auth/authGuards';

const loadCertificates = async () => ({ Component: (await import('./pages/certificates/CertificatesPage')).CertificatesPage });
const loadCourseComplete = async () => ({ Component: (await import('./pages/course-complete/CourseCompletePage')).CourseCompletePage });
const loadMessages = async () => ({ Component: (await import('./pages/messages/MessagesPage')).MessagesPage });
const loadDiscussions = async () => ({ Component: (await import('./pages/discussions/DiscussionsPage')).DiscussionsPage });
const loadDiscussion = async () => ({ Component: (await import('./pages/discussions/DiscussionThreadPage')).DiscussionThreadPage });
const loadAskAi = async () => ({ Component: (await import('./pages/ask-ai/AskAiPage')).AskAiPage });
const loadSettings = async () => ({ Component: (await import('./pages/settings/SettingsPage')).SettingsPage });
const loadCatalog = async () => ({ Component: (await import('./pages/catalog/CatalogPage')).CatalogPage });
const loadCatalogDetail = async () => ({ Component: (await import('./pages/catalog/CatalogDetailPage')).CatalogDetailPage });
const loadSignIn = async () => ({ Component: (await import('./pages/auth/SignInPage')).SignInPage });
const loadTwoStep = async () => ({ Component: (await import('./pages/auth/TwoStepPage')).TwoStepPage });
const loadCreateAccount = async () => ({ Component: (await import('./pages/auth/CreateAccountPage')).CreateAccountPage });
const loadVerifyEmail = async () => ({ Component: (await import('./pages/auth/VerifyEmailPage')).VerifyEmailPage });
const loadOnboardingProfile = async () => ({ Component: (await import('./pages/auth/OnboardingPages')).OnboardingProfilePage });
const loadOnboardingInterests = async () => ({ Component: (await import('./pages/auth/OnboardingPages')).OnboardingInterestsPage });
const loadCheckout = async () => ({ Component: (await import('./pages/catalog/CheckoutPage')).CheckoutPage });

const router = createBrowserRouter([
  {
    element: <RedirectIfSignedIn />,
    children: [
      { path: 'sign-in', lazy: loadSignIn },
      { path: 'sign-in/verify', lazy: loadTwoStep },
      { path: 'sign-up', lazy: loadCreateAccount },
      { path: 'sign-up/verify', lazy: loadVerifyEmail },
    ],
  },
  {
    element: (
      <RequireAuth>
        <Outlet />
      </RequireAuth>
    ),
    children: [
      { path: 'onboarding', element: <Navigate to="/onboarding/profile" replace /> },
      { path: 'onboarding/profile', lazy: loadOnboardingProfile },
      { path: 'onboarding/interests', lazy: loadOnboardingInterests },
    ],
  },
  {
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'courses', element: <CoursesPage /> },
      { path: 'catalog', lazy: loadCatalog },
      { path: 'catalog/:courseId/checkout/:checkoutStage?', lazy: loadCheckout },
      { path: 'catalog/:courseId/:stage?', lazy: loadCatalogDetail },
      { path: 'courses/:courseId', element: <CourseHomePage /> },
      { path: 'courses/:courseId/complete', lazy: loadCourseComplete },
      { path: 'courses/:courseId/lessons/:lessonNumber', element: <LessonPage /> },
      { path: 'courses/:courseId/lessons/:lessonNumber/quiz', element: <QuizPage /> },
      { path: 'courses/:courseId/lessons/:lessonNumber/quiz/result', element: <QuizResultPage /> },
      { path: 'assignments', element: <AssignmentsPage /> },
      { path: 'calendar', element: <CalendarPage /> },
      { path: 'progress', element: <ProgressPage /> },
      { path: 'progress/goal', element: <ProgressPage /> },
      { path: 'certificates', lazy: loadCertificates },
      { path: 'certificates/:certificateId', lazy: loadCertificates },
      { path: 'c/:certificateId', lazy: loadCertificates },
      { path: 'verify', lazy: loadCertificates },
      { path: 'messages', lazy: loadMessages },
      { path: 'discussions', lazy: loadDiscussions },
      { path: 'discussions/:threadId', lazy: loadDiscussion },
      { path: 'ask-ai', lazy: loadAskAi },
      { path: 'settings/:section?', lazy: loadSettings },
      { path: 'assignments/:assignmentId', element: <AssignmentPage /> },
      { path: '*', element: <PlaceholderPage /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  </StrictMode>,
);
