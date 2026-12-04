import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.jsx';
import { CourseDetailsPage, CourseListPage } from './pages/CoursePages.jsx';
import { LearningPage, MyCoursesPage, QuizResultPage, StudentDashboardPage } from './pages/StudentPages.jsx';
import AdminPage from './pages/AdminPage.jsx';
import AdminCoursesPage from './pages/AdminCoursesPage.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Loading from './components/Loading.jsx';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <Loading label="Preparing your learning space…" />;
  return <Navigate to={user ? (user.role === 'ADMIN' ? '/admin' : '/dashboard') : '/courses'} replace />;
}

export default function App() {
  return <Routes><Route element={<Layout />}>
    <Route index element={<HomeRedirect />} />
    <Route path="login" element={<LoginPage />} />
    <Route path="register" element={<RegisterPage />} />
    <Route path="courses" element={<CourseListPage />} />
    <Route path="courses/:courseId" element={<CourseDetailsPage />} />
    <Route element={<ProtectedRoute role="STUDENT" />}>
      <Route path="dashboard" element={<StudentDashboardPage />} />
      <Route path="my-courses" element={<MyCoursesPage />} />
      <Route path="quizzes/:quizId/result" element={<QuizResultPage />} />
    </Route>
    <Route element={<ProtectedRoute />}>
      <Route path="courses/:courseId/learning" element={<LearningPage />} />
    </Route>
    <Route element={<ProtectedRoute role="ADMIN" />}>
      <Route path="admin" element={<AdminPage />} />
      <Route path="admin/courses" element={<AdminCoursesPage />} />
    </Route>
    <Route path="*" element={<main className="empty-state">Page not found. <a href="/courses">Browse courses</a>.</main>} />
  </Route></Routes>;
}
