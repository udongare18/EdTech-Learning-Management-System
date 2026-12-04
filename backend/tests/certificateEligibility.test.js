import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateCertificateEligibility } from '../utils/certificateEligibility.js';

const lesson = { _id: 'lesson-1', title: 'Introduction' };
const quiz = { _id: 'quiz-1', title: 'Final check', passingPercentage: 60 };

test('issues eligibility after every lesson and quiz threshold is met', () => {
  const result = evaluateCertificateEligibility({
    enrolled: true,
    lessons: [lesson],
    completedLessonIds: ['lesson-1'],
    quizzes: [quiz],
    attempts: [{ quiz: 'quiz-1', score: 3, total: 4 }]
  });
  assert.deepEqual(result, { eligible: true, requirements: [] });
});

test('does not qualify incomplete lessons or an unpassed required quiz', () => {
  const result = evaluateCertificateEligibility({
    enrolled: true,
    lessons: [lesson],
    completedLessonIds: [],
    quizzes: [quiz],
    attempts: [{ quiz: 'quiz-1', score: 2, total: 4 }]
  });
  assert.equal(result.eligible, false);
  assert.equal(result.requirements.length, 2);
});

test('course without quizzes qualifies when its lessons are complete', () => {
  const result = evaluateCertificateEligibility({
    enrolled: true,
    lessons: [lesson],
    completedLessonIds: ['lesson-1'],
    quizzes: [],
    attempts: []
  });
  assert.equal(result.eligible, true);
});

test('does not issue for an empty course or a student who is not enrolled', () => {
  const empty = evaluateCertificateEligibility({
    enrolled: true, lessons: [], completedLessonIds: [], quizzes: [], attempts: []
  });
  const notEnrolled = evaluateCertificateEligibility({
    enrolled: false, lessons: [lesson], completedLessonIds: ['lesson-1'], quizzes: [], attempts: []
  });
  assert.equal(empty.eligible, false);
  assert.equal(notEnrolled.eligible, false);
  assert.match(notEnrolled.requirements[0], /Enroll/);
});

test('each quiz uses its configured passing percentage and successful past attempts count', () => {
  const result = evaluateCertificateEligibility({
    enrolled: true,
    lessons: [],
    completedLessonIds: [],
    quizzes: [{ _id: 'quiz-1', title: 'Advanced check', passingPercentage: 75 }],
    attempts: [{ quiz: 'quiz-1', score: 3, total: 4 }]
  });
  assert.equal(result.eligible, true);
});
