import { randomBytes } from 'node:crypto';
import Certificate from '../models/Certificate.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Lesson from '../models/Lesson.js';
import Progress from '../models/Progress.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import { evaluateCertificateEligibility } from '../utils/certificateEligibility.js';

export async function evaluateAndIssueCertificate(student, courseId) {
  const existing = await Certificate.findOne({ student: student._id, course: courseId });
  if (existing) return { certificate: existing, eligible: true, requirements: [] };

  const [enrollment, course, lessons, progress, quizzes] = await Promise.all([
    Enrollment.exists({ student: student._id, course: courseId }),
    Course.findById(courseId).populate('instructor', 'name'),
    Lesson.find({ course: courseId }).select('_id title'),
    Progress.findOne({ student: student._id, course: courseId }).select('completedLessons'),
    Quiz.find({ course: courseId }).select('_id title passingPercentage')
  ]);
  if (!course) return { certificate: null, eligible: false, requirements: ['Course is no longer available.'] };

  const attempts = quizzes.length
    ? await QuizAttempt.find({
      student: student._id,
      quiz: { $in: quizzes.map(quiz => quiz._id) },
      attemptStatus: { $ne: 'IN_PROGRESS' }
    }).select('quiz score total')
    : [];
  const eligibility = evaluateCertificateEligibility({
    enrolled: Boolean(enrollment),
    lessons,
    completedLessonIds: progress?.completedLessons || [],
    quizzes,
    attempts
  });
  if (!eligibility.eligible) return { certificate: null, ...eligibility };

  const issuedAt = new Date();
  try {
    const certificate = await Certificate.create({
      student: student._id,
      course: course._id,
      certificateId: `LW-${randomBytes(9).toString('hex').toUpperCase()}`,
      studentName: student.name,
      courseName: course.title,
      instructorName: course.instructor?.name || '',
      completedAt: issuedAt,
      issuedAt
    });
    return { certificate, ...eligibility };
  } catch (error) {
    if (error.code !== 11000) throw error;
    const certificate = await Certificate.findOne({ student: student._id, course: course._id });
    if (!certificate) throw error;
    return { certificate, eligible: true, requirements: [] };
  }
}
