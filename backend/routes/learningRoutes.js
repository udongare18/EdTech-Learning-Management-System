import { Router } from 'express';
import {
  completeLesson,
  courseProgress,
  enroll,
  getCurrentTimedAttempt,
  getQuizResult,
  myCourses,
  saveTimedAnswers,
  startTimedAttempt,
  submitAttempt,
  submitTimedAttempt
} from '../controllers/learningController.js';
import { studentDashboard, adminDashboard } from '../controllers/dashboardController.js';
import { getAdminCourse, listAdminCourses } from '../controllers/courseController.js';
import { protect, allowRoles } from '../middleware/auth.js';
import { requireCourseAccess } from '../middleware/courseAccess.js';

const router = Router();
router.get('/admin/courses', protect, allowRoles('ADMIN'), listAdminCourses);
router.get('/admin/courses/:courseId', protect, allowRoles('ADMIN'), getAdminCourse);
router.post('/enrollments/:courseId', protect, allowRoles('STUDENT'), enroll);
router.get('/enrollments/me', protect, allowRoles('STUDENT'), myCourses);
router.patch('/lessons/:lessonId/complete', protect, allowRoles('STUDENT'), completeLesson);
router.get('/quizzes/:quizId/attempts/current', protect, allowRoles('STUDENT'), getCurrentTimedAttempt);
router.post('/quizzes/:quizId/attempts/start', protect, allowRoles('STUDENT'), startTimedAttempt);
router.patch('/quizzes/:quizId/attempts/:attemptId/answers', protect, allowRoles('STUDENT'), saveTimedAnswers);
router.post('/quizzes/:quizId/attempts/:attemptId/submit', protect, allowRoles('STUDENT'), submitTimedAttempt);
router.get('/quizzes/:quizId/attempts/me', protect, allowRoles('STUDENT'), getQuizResult);
router.post('/quizzes/:quizId/attempts', protect, allowRoles('STUDENT'), submitAttempt);
router.get('/progress/:courseId', protect, allowRoles('STUDENT'), courseProgress);
router.get('/dashboard/student', protect, allowRoles('STUDENT'), studentDashboard);
router.get('/dashboard/admin', protect, allowRoles('ADMIN'), adminDashboard);
export default router;
