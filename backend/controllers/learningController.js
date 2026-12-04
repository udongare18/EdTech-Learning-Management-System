import asyncHandler from 'express-async-handler';
import Enrollment from '../models/Enrollment.js';
import Lesson from '../models/Lesson.js';
import Progress from '../models/Progress.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Course from '../models/Course.js';
import AppError from '../utils/AppError.js';
import { scoreQuiz } from '../utils/quizScoring.js';
import { evaluateAndIssueCertificate } from '../services/certificates.js';

export const enroll = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course || !course.published) throw new AppError('Course not found.', 404);
  try {
    const enrollment = await Enrollment.create({ student: req.user._id, course: course._id });
    await Progress.create({ student: req.user._id, course: course._id });
    res.status(201).json({ enrollment, message: 'Successfully enrolled.' });
  } catch (error) {
    if (error.code === 11000) throw new AppError('You are already enrolled in this course.', 409);
    throw error;
  }
});

export const myCourses = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id }).populate('course');
  res.json({ courses: enrollments.map(enrollment => enrollment.course) });
});

export const listLessons = asyncHandler(async (req, res) => {
  const lessons = await Lesson.find({ course: req.params.courseId }).sort({ order: 1 });
  res.json({ lessons });
});

export const createLesson = asyncHandler(async (req, res) => {
  const { title, content, videoUrl = '', order = 1 } = req.body;
  if (typeof title !== 'string' || typeof content !== 'string' || !title.trim() || !content.trim()) {
    throw new AppError('Lesson title and content are required.', 400);
  }
  const lesson = await Lesson.create({ course: req.params.courseId, title, content, videoUrl, order });
  res.status(201).json({ lesson });
});

export const updateLesson = asyncHandler(async (req, res) => {
  const { title, content, videoUrl = '', order = 1 } = req.body;
  if (typeof title !== 'string' || typeof content !== 'string' || !title.trim() || !content.trim()) {
    throw new AppError('Lesson title and content are required.', 400);
  }
  const lesson = await Lesson.findOneAndUpdate(
    { _id: req.params.lessonId, course: req.params.courseId },
    { title, content, videoUrl, order },
    { new: true, runValidators: true }
  );
  if (!lesson) throw new AppError('Lesson not found.', 404);
  res.json({ lesson });
});

export const deleteLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findOneAndDelete({ _id: req.params.lessonId, course: req.params.courseId });
  if (!lesson) throw new AppError('Lesson not found.', 404);
  await Progress.updateMany({ course: req.params.courseId }, { $pull: { completedLessons: lesson._id } });
  res.json({ message: 'Lesson deleted.' });
});

export const completeLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.lessonId);
  if (!lesson) throw new AppError('Lesson not found.', 404);
  if (!await Enrollment.exists({ student: req.user._id, course: lesson.course })) {
    throw new AppError('Enroll in this course before marking lessons complete.', 403);
  }
  const progress = await Progress.findOneAndUpdate(
    { student: req.user._id, course: lesson.course },
    { $addToSet: { completedLessons: lesson._id } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  const certificate = await evaluateAndIssueCertificate(req.user, lesson.course);
  res.json({ progress, certificate: certificate.certificate });
});

export const listQuizzes = asyncHandler(async (req, res) => {
  const quizzes = await Quiz.find({ course: req.params.courseId });
  res.json({ quizzes: quizzes.map(quiz => ({
    _id: quiz._id,
    course: quiz.course,
    title: quiz.title,
    durationMinutes: quiz.durationMinutes,
    passingPercentage: quiz.passingPercentage,
    questions: quiz.questions.map(({ _id: questionId, prompt, options, correctAnswer }) => ({
      _id: questionId,
      prompt,
      options,
      ...(req.user.role === 'ADMIN' ? { correctAnswer } : {})
    }))
  })) });
});

function validateQuizInput(body, updating = false) {
  const { title, questions } = body;
  if (typeof title !== 'string' || !title.trim() || !Array.isArray(questions) || !questions.length) {
    throw new AppError('Quiz title and at least one question are required.', 400);
  }
  for (const question of questions) {
    if (typeof question.prompt !== 'string' || !question.prompt.trim() || !Array.isArray(question.options) || question.options.length < 2 ||
        question.options.some(option => typeof option !== 'string' || !option.trim()) ||
        !Number.isInteger(question.correctAnswer) || question.correctAnswer < 0 || question.correctAnswer >= question.options.length) {
      throw new AppError('Each question needs a prompt, at least two options, and a valid correct answer index.', 400);
    }
  }
  if (Object.hasOwn(body, 'durationMinutes')) {
    const duration = body.durationMinutes;
    if (duration !== null && (!Number.isInteger(duration) || duration < 1 || duration > 180)) {
      throw new AppError('Quiz duration must be between 1 and 180 whole minutes, or disabled.', 400);
    }
  }
  if (!updating || Object.hasOwn(body, 'passingPercentage')) {
    const passingPercentage = body.passingPercentage;
    if (passingPercentage !== undefined && (!Number.isInteger(passingPercentage) || passingPercentage < 1 || passingPercentage > 100)) {
      throw new AppError('Passing percentage must be a whole number between 1 and 100.', 400);
    }
  }
}

export const createQuiz = asyncHandler(async (req, res) => {
  validateQuizInput(req.body);
  const { title, questions, durationMinutes = null, passingPercentage = 60 } = req.body;
  const quiz = await Quiz.create({ course: req.params.courseId, title, questions, durationMinutes, passingPercentage });
  res.status(201).json({ quiz });
});

export const updateQuiz = asyncHandler(async (req, res) => {
  validateQuizInput(req.body, true);
  const quiz = await Quiz.findOne({ _id: req.params.quizId, course: req.params.courseId });
  if (!quiz) throw new AppError('Quiz not found.', 404);
  quiz.title = req.body.title;
  quiz.questions = req.body.questions;
  if (Object.hasOwn(req.body, 'durationMinutes')) quiz.durationMinutes = req.body.durationMinutes;
  if (Object.hasOwn(req.body, 'passingPercentage')) quiz.passingPercentage = req.body.passingPercentage;
  await quiz.save();
  res.json({ quiz });
});

export const deleteQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findOneAndDelete({ _id: req.params.quizId, course: req.params.courseId });
  if (!quiz) throw new AppError('Quiz not found.', 404);
  await QuizAttempt.deleteMany({ quiz: quiz._id });
  res.json({ message: 'Quiz deleted.' });
});

function timedAttemptResponse(attempt) {
  return {
    id: String(attempt._id),
    quizId: String(attempt.quiz),
    answers: attempt.answers,
    questionSnapshot: attempt.questionSnapshot,
    attemptStatus: attempt.attemptStatus,
    startedAt: attempt.startedAt,
    expiresAt: attempt.expiresAt,
    submittedAt: attempt.submittedAt,
    durationMinutes: attempt.durationMinutes,
    autoSubmitted: attempt.autoSubmitted,
    score: attempt.score,
    total: attempt.total,
    feedback: attempt.feedback
  };
}

async function finalizeTimedAttempt(attemptId, studentId, { requireExpired = false } = {}) {
  for (let retry = 0; retry < 5; retry += 1) {
    const attempt = await QuizAttempt.findOne({ _id: attemptId, student: studentId });
    if (!attempt) throw new AppError('Quiz attempt not found.', 404);
    if (attempt.attemptStatus !== 'IN_PROGRESS') return attempt;

    const submittedAt = new Date();
    const automatic = submittedAt >= attempt.expiresAt;
    if (requireExpired && !automatic) throw new AppError('Quiz time has not expired.', 409);

    const questions = attempt.questionSnapshot.map((question, index) => ({
      ...(typeof question.toObject === 'function' ? question.toObject() : question),
      correctAnswer: attempt.correctAnswers[index]
    }));
    const answers = questions.map((_, index) => Number.isInteger(attempt.answers[index]) ? attempt.answers[index] : -1);
    const result = scoreQuiz(questions, answers, { allowUnanswered: true });
    const expiresFilter = automatic ? { $lte: submittedAt } : { $gt: submittedAt };
    const updatedAttempt = await QuizAttempt.findOneAndUpdate(
      {
        _id: attempt._id,
        student: studentId,
        attemptStatus: 'IN_PROGRESS',
        __v: attempt.__v,
        expiresAt: expiresFilter
      },
      {
        $set: {
          answers,
          feedback: result.feedback,
          score: result.score,
          total: result.total,
          attemptStatus: 'SUBMITTED',
          submittedAt,
          autoSubmitted: automatic
        },
        $inc: { __v: 1 }
      },
      { new: true, runValidators: true }
    );
    if (updatedAttempt) return updatedAttempt;
  }
  const latest = await QuizAttempt.findOne({ _id: attemptId, student: studentId });
  if (latest?.attemptStatus !== 'IN_PROGRESS') return latest;
  throw new AppError('The quiz attempt changed while being submitted. Please retry.', 409);
}

async function verifyQuizEnrollment(quizId, studentId) {
  const quiz = await Quiz.findById(quizId);
  if (!quiz) throw new AppError('Quiz not found.', 404);
  if (!await Enrollment.exists({ student: studentId, course: quiz.course })) {
    throw new AppError('Enroll in this course before attempting its quizzes.', 403);
  }
  return quiz;
}

export const startTimedAttempt = asyncHandler(async (req, res) => {
  const quiz = await verifyQuizEnrollment(req.params.quizId, req.user._id);
  if (!quiz.durationMinutes) throw new AppError('This quiz does not have a timer enabled.', 400);

  let activeAttempt = await QuizAttempt.findOne({
    student: req.user._id,
    quiz: quiz._id,
    attemptStatus: 'IN_PROGRESS'
  });
  if (activeAttempt) {
    if (new Date() >= activeAttempt.expiresAt) {
      activeAttempt = await finalizeTimedAttempt(activeAttempt._id, req.user._id, { requireExpired: true });
      await evaluateAndIssueCertificate(req.user, quiz.course);
    }
    return res.json({
      attempt: timedAttemptResponse(activeAttempt),
      autoSubmitted: activeAttempt.autoSubmitted,
      serverNow: new Date().toISOString()
    });
  }

  const startedAt = new Date();
  try {
    activeAttempt = await QuizAttempt.create({
      student: req.user._id,
      quiz: quiz._id,
      answers: Array(quiz.questions.length).fill(-1),
      questionSnapshot: quiz.questions.map(({ prompt, options }) => ({ prompt, options })),
      correctAnswers: quiz.questions.map(question => question.correctAnswer),
      total: quiz.questions.length,
      attemptStatus: 'IN_PROGRESS',
      startedAt,
      expiresAt: new Date(startedAt.getTime() + quiz.durationMinutes * 60_000),
      durationMinutes: quiz.durationMinutes
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    activeAttempt = await QuizAttempt.findOne({
      student: req.user._id,
      quiz: quiz._id,
      attemptStatus: 'IN_PROGRESS'
    });
    if (!activeAttempt) throw error;
  }
  res.status(201).json({
    attempt: timedAttemptResponse(activeAttempt),
    autoSubmitted: false,
    serverNow: new Date().toISOString()
  });
});

export const getCurrentTimedAttempt = asyncHandler(async (req, res) => {
  const quiz = await verifyQuizEnrollment(req.params.quizId, req.user._id);
  const attempt = await QuizAttempt.findOne({
    student: req.user._id,
    quiz: quiz._id,
    attemptStatus: 'IN_PROGRESS'
  });
  if (!attempt) return res.json({ attempt: null, timed: Boolean(quiz.durationMinutes), serverNow: new Date().toISOString() });

  let currentAttempt = attempt;
  if (new Date() >= attempt.expiresAt) {
    currentAttempt = await finalizeTimedAttempt(attempt._id, req.user._id, { requireExpired: true });
    await evaluateAndIssueCertificate(req.user, quiz.course);
  }
  res.json({
    attempt: timedAttemptResponse(currentAttempt),
    autoSubmitted: currentAttempt.autoSubmitted,
    serverNow: new Date().toISOString()
  });
});

export const saveTimedAnswers = asyncHandler(async (req, res) => {
  const quiz = await verifyQuizEnrollment(req.params.quizId, req.user._id);
  const attempt = await QuizAttempt.findOne({
    _id: req.params.attemptId,
    student: req.user._id,
    quiz: quiz._id
  });
  if (!attempt) throw new AppError('Quiz attempt not found.', 404);
  const { answers } = req.body;
  if (!Array.isArray(answers) || answers.length !== attempt.questionSnapshot.length ||
      answers.some((answer, index) => !Number.isInteger(answer) ||
        (answer !== -1 && (answer < 0 || answer >= attempt.questionSnapshot[index].options.length)))) {
    throw new AppError('Submit a valid answer selection for each question.', 400);
  }
  const now = new Date();
  const updatedAttempt = await QuizAttempt.findOneAndUpdate(
    {
      _id: attempt._id,
      student: req.user._id,
      quiz: quiz._id,
      attemptStatus: 'IN_PROGRESS',
      expiresAt: { $gt: now }
    },
    { $set: { answers }, $inc: { __v: 1 } },
    { new: true, runValidators: true }
  );
  if (!updatedAttempt) {
    if (attempt.attemptStatus === 'IN_PROGRESS' && now >= attempt.expiresAt) {
      await finalizeTimedAttempt(attempt._id, req.user._id, { requireExpired: true });
      await evaluateAndIssueCertificate(req.user, quiz.course);
      throw new AppError('Quiz time has expired. The saved answers have been submitted.', 409);
    }
    throw new AppError('This quiz attempt is no longer accepting answers.', 409);
  }
  res.json({ attempt: timedAttemptResponse(updatedAttempt), serverNow: new Date().toISOString() });
});

export const submitTimedAttempt = asyncHandler(async (req, res) => {
  const quiz = await verifyQuizEnrollment(req.params.quizId, req.user._id);
  const attempt = await QuizAttempt.findOne({
    _id: req.params.attemptId,
    student: req.user._id,
    quiz: quiz._id
  });
  if (!attempt) throw new AppError('Quiz attempt not found.', 404);

  const submittedAttempt = await finalizeTimedAttempt(attempt._id, req.user._id, {
    requireExpired: req.body?.automatic === true
  });
  const certificate = await evaluateAndIssueCertificate(req.user, quiz.course);
  const percentage = submittedAttempt.total
    ? Math.round(submittedAttempt.score / submittedAttempt.total * 100)
    : 0;
  res.status(attempt.attemptStatus === 'IN_PROGRESS' ? 201 : 200).json({
    attempt: timedAttemptResponse(submittedAttempt),
    percentage,
    autoSubmitted: submittedAttempt.autoSubmitted,
    certificate: certificate.certificate
  });
});

export const submitAttempt = asyncHandler(async (req, res) => {
  const { answers } = req.body;
  const quiz = await Quiz.findById(req.params.quizId);
  if (!quiz) throw new AppError('Quiz not found.', 404);
  if (quiz.durationMinutes) throw new AppError('Start this timed quiz before submitting answers.', 400);
  if (!await Enrollment.exists({ student: req.user._id, course: quiz.course })) {
    throw new AppError('Enroll in this course before attempting its quizzes.', 403);
  }
  const result = scoreQuiz(quiz.questions, answers);
  const attempt = await QuizAttempt.create({
    student: req.user._id,
    quiz: quiz._id,
    answers,
    questionSnapshot: quiz.questions.map(({ prompt, options }) => ({ prompt, options })),
    feedback: result.feedback,
    score: result.score,
    total: result.total,
    attemptStatus: 'SUBMITTED',
    submittedAt: new Date()
  });
  const certificate = await evaluateAndIssueCertificate(req.user, quiz.course);
  res.status(201).json({ attempt, percentage: result.percentage, certificate: certificate.certificate });
});

export const courseProgress = asyncHandler(async (req, res) => {
  if (!await Enrollment.exists({ student: req.user._id, course: req.params.courseId })) {
    throw new AppError('Enroll in this course to view your progress.', 403);
  }
  const progress = await Progress.findOne({ student: req.user._id, course: req.params.courseId });
  const totalLessons = await Lesson.countDocuments({ course: req.params.courseId });
  const completedLessons = progress?.completedLessons.length || 0;
  res.json({
    course: req.params.courseId,
    completedLessonIds: progress?.completedLessons.map(String) || [],
    completedLessons,
    totalLessons,
    percentage: totalLessons ? Math.round(completedLessons / totalLessons * 100) : 0
  });
});

export const getQuizResult = asyncHandler(async (req, res) => {
  const activeAttempt = await QuizAttempt.findOne({
    student: req.user._id,
    quiz: req.params.quizId,
    attemptStatus: 'IN_PROGRESS'
  });
  if (activeAttempt && new Date() >= activeAttempt.expiresAt) {
    await finalizeTimedAttempt(activeAttempt._id, req.user._id, { requireExpired: true });
    const quiz = await Quiz.findById(req.params.quizId);
    if (quiz) await evaluateAndIssueCertificate(req.user, quiz.course);
  }
  const attempt = await QuizAttempt.findOne({
    student: req.user._id,
    quiz: req.params.quizId,
    attemptStatus: { $ne: 'IN_PROGRESS' }
  })
    .sort({ createdAt: -1 })
    .populate('quiz', 'title questions course');
  if (!attempt) throw new AppError('No quiz attempt was found.', 404);
  const feedback = attempt.feedback.length
    ? attempt.feedback
    : attempt.quiz.questions.map((question, index) => ({
      selectedAnswer: attempt.answers[index],
      correctAnswer: question.correctAnswer,
      isCorrect: attempt.answers[index] === question.correctAnswer
    }));
  const questions = attempt.questionSnapshot.length
    ? attempt.questionSnapshot
    : attempt.quiz.questions.map(({ prompt, options }) => ({ prompt, options }));
  res.json({
    attempt: {
      id: attempt._id,
      courseId: attempt.quiz.course,
      title: attempt.quiz.title,
      score: attempt.score,
      total: attempt.total,
      percentage: attempt.total ? Math.round(attempt.score / attempt.total * 100) : 0,
      feedback,
      questions,
      attemptedAt: attempt.submittedAt || attempt.createdAt,
      autoSubmitted: attempt.autoSubmitted,
      passingPercentage: attempt.quiz.passingPercentage,
      passed: Math.round(attempt.score / attempt.total * 100) >= attempt.quiz.passingPercentage
    }
  });
});
