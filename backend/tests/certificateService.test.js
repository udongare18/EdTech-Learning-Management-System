import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Certificate from '../models/Certificate.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Lesson from '../models/Lesson.js';
import Progress from '../models/Progress.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import { evaluateAndIssueCertificate } from '../services/certificates.js';

const student = { _id: new mongoose.Types.ObjectId(), name: 'Asha Iyer' };
const courseId = new mongoose.Types.ObjectId();
const lessonId = new mongoose.Types.ObjectId();
const quizId = new mongoose.Types.ObjectId();
const course = { _id: courseId, title: 'JavaScript Foundations', instructor: { name: 'Taylor Morgan' } };
const certificate = {
  certificateId: 'LW-1234567890ABCDEF12',
  student: student._id,
  course: courseId,
  studentName: student.name,
  courseName: course.title,
  instructorName: 'Taylor Morgan'
};

function mockEligibleCourse(t, attempts = [{ quiz: quizId, score: 3, total: 4 }]) {
  t.mock.method(Enrollment, 'exists', async () => true);
  t.mock.method(Course, 'findById', () => ({ populate: async () => course }));
  t.mock.method(Lesson, 'find', () => ({ select: async () => [{ _id: lessonId, title: 'Introduction' }] }));
  t.mock.method(Progress, 'findOne', () => ({ select: async () => ({ completedLessons: [lessonId] }) }));
  t.mock.method(Quiz, 'find', () => ({ select: async () => [{ _id: quizId, title: 'Final check', passingPercentage: 60 }] }));
  t.mock.method(QuizAttempt, 'find', () => ({ select: async () => attempts }));
}

test('issues a certificate once and snapshots verified student/course identity', async t => {
  mockEligibleCourse(t);
  t.mock.method(Certificate, 'findOne', async () => null);
  let created;
  t.mock.method(Certificate, 'create', async values => {
    created = values;
    return { ...values, certificateId: 'LW-GENERATED' };
  });

  const result = await evaluateAndIssueCertificate(student, courseId);

  assert.equal(result.eligible, true);
  assert.equal(result.certificate.certificateId, 'LW-GENERATED');
  assert.equal(created.studentName, student.name);
  assert.equal(created.courseName, course.title);
  assert.equal(created.instructorName, 'Taylor Morgan');
  assert.match(created.certificateId, /^LW-[A-F0-9]{18}$/);
});

test('does not create a certificate while required quiz score is below its threshold', async t => {
  mockEligibleCourse(t, [{ quiz: quizId, score: 2, total: 4 }]);
  t.mock.method(Certificate, 'findOne', async () => null);
  const create = t.mock.method(Certificate, 'create', async () => assert.fail('ineligible course must not issue'));

  const result = await evaluateAndIssueCertificate(student, courseId);

  assert.equal(result.eligible, false);
  assert.match(result.requirements[0], /Pass "Final check" with at least 60%/);
  assert.equal(create.mock.callCount(), 0);
});

test('returns an existing certificate unchanged without reissuing or querying eligibility', async t => {
  const find = t.mock.method(Certificate, 'findOne', async () => certificate);
  const create = t.mock.method(Certificate, 'create', async () => assert.fail('certificate must not be recreated'));

  const result = await evaluateAndIssueCertificate(student, courseId);

  assert.equal(result.certificate, certificate);
  assert.equal(find.mock.callCount(), 1);
  assert.equal(create.mock.callCount(), 0);
});

test('duplicate-creation races return the unique existing student/course certificate', async t => {
  mockEligibleCourse(t);
  let findCalls = 0;
  t.mock.method(Certificate, 'findOne', async () => (++findCalls === 1 ? null : certificate));
  t.mock.method(Certificate, 'create', async () => {
    const error = new Error('duplicate key');
    error.code = 11000;
    throw error;
  });

  const result = await evaluateAndIssueCertificate(student, courseId);

  assert.equal(result.certificate, certificate);
  assert.equal(result.eligible, true);
});
