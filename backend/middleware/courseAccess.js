import asyncHandler from 'express-async-handler';
import Enrollment from '../models/Enrollment.js';
import Course from '../models/Course.js';
import AppError from '../utils/AppError.js';

export const requireCourseAccess = asyncHandler(async (req, res, next) => {
  const courseId = req.params.courseId;
  const course = await Course.findById(courseId);
  if (!course) throw new AppError('Course not found.', 404);
  if (req.user.role !== 'ADMIN') {
    const enrollment = await Enrollment.exists({ student: req.user._id, course: courseId });
    if (!enrollment) throw new AppError('Enroll in this course to access its lessons and quizzes.', 403);
  }
  req.course = course;
  next();
});
