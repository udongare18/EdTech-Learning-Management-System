import asyncHandler from 'express-async-handler';
import Enrollment from '../models/Enrollment.js';
import Progress from '../models/Progress.js';
import Lesson from '../models/Lesson.js';
import QuizAttempt from '../models/QuizAttempt.js';
import User from '../models/User.js';
import Course from '../models/Course.js';
import Quiz from '../models/Quiz.js';

export const studentDashboard = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id }).populate('course');
  const courseIds = enrollments.map(item => item.course?._id).filter(Boolean);
  const [progressRows, lessonCounts, attempts, recommendations] = await Promise.all([
    Progress.find({ student: req.user._id, course: { $in: courseIds } }),
    Lesson.aggregate([{ $match: { course: { $in: courseIds } } }, { $group: { _id: '$course', total: { $sum: 1 } } }]),
    QuizAttempt.find({ student: req.user._id, attemptStatus: { $ne: 'IN_PROGRESS' } }).populate('quiz', 'title course').sort({ createdAt: -1 }).limit(5),
    Course.find({ published: true, _id: { $nin: courseIds } }).populate('instructor', 'name').sort({ createdAt: -1 }).limit(3)
  ]);
  const counts = new Map(lessonCounts.map(item => [String(item._id), item.total]));
  const progressMap = new Map(progressRows.map(item => [String(item.course), item]));
  const courses = enrollments.filter(item => item.course).map(({ course }) => {
    const total = counts.get(String(course._id)) || 0;
    const completed = progressMap.get(String(course._id))?.completedLessons.length || 0;
    return { course, completedLessons: completed, totalLessons: total, progress: total ? Math.round(completed / total * 100) : 0 };
  });
  const completedCourses = courses.filter(item => item.totalLessons > 0 && item.progress === 100).length;
  const averageProgress = courses.length ? Math.round(courses.reduce((sum, item) => sum + item.progress, 0) / courses.length) : 0;
  res.json({
    courses,
    completedCourses,
    inProgressCourses: courses.filter(item => item.progress < 100).length,
    overallProgress: averageProgress,
    recommendations,
    quizScores: attempts.map(item => ({
      id: item._id,
      quizId: item.quiz?._id,
      courseId: item.quiz?.course,
      title: item.quiz?.title || 'Quiz',
      score: item.score,
      total: item.total,
      percentage: item.total ? Math.round(item.score / item.total * 100) : 0,
      attemptedAt: item.createdAt
    }))
  });
});

export const adminDashboard = asyncHandler(async (req, res) => {
  const [courseCount, studentCount, enrollmentCount, quizCount, lessonCount, recentCourses] = await Promise.all([
    Course.countDocuments(),
    User.countDocuments({ role: 'STUDENT' }),
    Enrollment.countDocuments(),
    Quiz.countDocuments(),
    Lesson.countDocuments(),
    Course.find().populate('instructor', 'name').sort({ updatedAt: -1 }).limit(5).lean()
  ]);
  res.json({ courseCount, studentCount, enrollmentCount, quizCount, lessonCount, recentCourses });
});
