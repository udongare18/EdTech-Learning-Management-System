import asyncHandler from 'express-async-handler';
import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Quiz from '../models/Quiz.js';
import Enrollment from '../models/Enrollment.js';
import Progress from '../models/Progress.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Certificate from '../models/Certificate.js';
import AppError from '../utils/AppError.js';

async function attachCourseStats(courses) {
  const ids = courses.map(course => course._id);
  if (!ids.length) return [];
  const [lessonCounts, quizCounts, enrollmentCounts] = await Promise.all([
    Lesson.aggregate([{ $match: { course: { $in: ids } } }, { $group: { _id: '$course', count: { $sum: 1 } } }]),
    Quiz.aggregate([{ $match: { course: { $in: ids } } }, { $group: { _id: '$course', count: { $sum: 1 } } }]),
    Enrollment.aggregate([{ $match: { course: { $in: ids } } }, { $group: { _id: '$course', count: { $sum: 1 } } }])
  ]);
  const countMap = rows => new Map(rows.map(row => [String(row._id), row.count]));
  const lessons = countMap(lessonCounts);
  const quizzes = countMap(quizCounts);
  const enrollments = countMap(enrollmentCounts);
  return courses.map(course => ({
    ...course.toObject(),
    lessonCount: lessons.get(String(course._id)) || 0,
    quizCount: quizzes.get(String(course._id)) || 0,
    enrollmentCount: enrollments.get(String(course._id)) || 0
  }));
}

function searchFilter(search) {
  if (search === undefined || search === '') return null;
  if (typeof search !== 'string') throw new AppError('Search must be a text value.', 400);
  if (!search.trim()) return null;
  const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return { $or: ['title', 'description', 'category'].map(field => ({ [field]: { $regex: escaped, $options: 'i' } })) };
}

function addCategoryFilter(filter, category) {
  if (category === undefined || category === '') return;
  if (typeof category !== 'string') throw new AppError('Category must be a text value.', 400);
  if (category.trim()) filter.category = category.trim();
}

export const listCourses = asyncHandler(async (req, res) => {
  const filter = { published: true };
  const search = searchFilter(req.query.search);
  if (search) Object.assign(filter, search);
  addCategoryFilter(filter, req.query.category);
  const [foundCourses, categories] = await Promise.all([
    Course.find(filter).populate('instructor', 'name').sort({ createdAt: -1 }),
    Course.distinct('category', { published: true })
  ]);
  const courses = await attachCourseStats(foundCourses);
  res.json({ courses, categories: categories.sort((left, right) => left.localeCompare(right)) });
});

export const listAdminCourses = asyncHandler(async (req, res) => {
  const filter = {};
  const search = searchFilter(req.query.search);
  if (search) Object.assign(filter, search);
  addCategoryFilter(filter, req.query.category);
  if (req.query.published !== undefined && !['true', 'false'].includes(req.query.published)) {
    throw new AppError('Publication filter must be true or false.', 400);
  }
  if (req.query.published === 'true') filter.published = true;
  if (req.query.published === 'false') filter.published = false;
  const [foundCourses, categories] = await Promise.all([
    Course.find(filter).populate('instructor', 'name').sort({ updatedAt: -1 }),
    Course.distinct('category')
  ]);
  res.json({ courses: await attachCourseStats(foundCourses), categories: categories.sort((left, right) => left.localeCompare(right)) });
});

export const getCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId).populate('instructor', 'name');
  if (!course) throw new AppError('Course not found.', 404);
  if (!course.published && req.user?.role !== 'ADMIN' &&
      !(req.user && await Enrollment.exists({ student: req.user._id, course: course._id }))) {
    throw new AppError('Course not found.', 404);
  }
  res.json({ course: (await attachCourseStats([course]))[0] });
});

export const getAdminCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId).populate('instructor', 'name');
  if (!course) throw new AppError('Course not found.', 404);
  res.json({ course: (await attachCourseStats([course]))[0] });
});

export const createCourse = asyncHandler(async (req, res) => {
  const { title, description, category } = req.body;
  if (![title, description, category].every(value => typeof value === 'string' && value.trim())) {
    throw new AppError('Title, description, and category are required.', 400);
  }
  if (req.body.published !== undefined && typeof req.body.published !== 'boolean') {
    throw new AppError('Publication status must be true or false.', 400);
  }
  const course = await Course.create({ title, description, category, published: req.body.published, instructor: req.user._id });
  res.status(201).json({ course });
});

export const updateCourse = asyncHandler(async (req, res) => {
  const { title, description, category, published } = req.body;
  if (![title, description, category].every(value => typeof value === 'string' && value.trim())) {
    throw new AppError('Title, description, and category are required.', 400);
  }
  if (published !== undefined && typeof published !== 'boolean') throw new AppError('Publication status must be true or false.', 400);
  const course = await Course.findByIdAndUpdate(req.params.courseId, { title, description, category, published }, { new: true, runValidators: true });
  if (!course) throw new AppError('Course not found.', 404);
  res.json({ course });
});

export const deleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) throw new AppError('Course not found.', 404);
  const quizzes = await Quiz.find({ course: course._id }).select('_id');
  await Promise.all([
    Lesson.deleteMany({ course: course._id }),
    Quiz.deleteMany({ course: course._id }),
    Enrollment.deleteMany({ course: course._id }),
    Progress.deleteMany({ course: course._id }),
    QuizAttempt.deleteMany({ quiz: { $in: quizzes.map(quiz => quiz._id) } }),
    Certificate.deleteMany({ course: course._id })
  ]);
  await Course.deleteOne({ _id: course._id });
  res.json({ message: 'Course deleted.' });
});
