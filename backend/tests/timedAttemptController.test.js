import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Certificate from '../models/Certificate.js';
import Enrollment from '../models/Enrollment.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import { saveTimedAnswers, startTimedAttempt, submitTimedAttempt } from '../controllers/learningController.js';

const quizId = new mongoose.Types.ObjectId();
const courseId = new mongoose.Types.ObjectId();
const studentId = new mongoose.Types.ObjectId();
const quiz = {
  _id: quizId,
  course: courseId,
  durationMinutes: 1,
  passingPercentage: 60,
  questions: [{ prompt: 'Choose the correct option.', options: ['A', 'B'], correctAnswer: 1 }]
};

function request(extra = {}) {
  return { params: { quizId: String(quizId) }, user: { _id: studentId, name: 'Asha Iyer' }, body: {}, ...extra };
}

function response() {
  return {
    statusCode: 200,
    data: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.data = data; return this; }
  };
}

function timedAttempt(overrides = {}) {
  const startedAt = new Date();
  return {
    _id: new mongoose.Types.ObjectId(),
    student: studentId,
    quiz: quizId,
    answers: [-1],
    questionSnapshot: [{ prompt: 'Choose the correct option.', options: ['A', 'B'] }],
    correctAnswers: [1],
    feedback: [],
    score: undefined,
    total: 1,
    attemptStatus: 'IN_PROGRESS',
    startedAt,
    expiresAt: new Date(startedAt.getTime() + 60_000),
    durationMinutes: 1,
    autoSubmitted: false,
    __v: 0,
    ...overrides
  };
}

test('starting a timed attempt uses server timestamps and does not expose the answer key', async t => {
  t.mock.method(Quiz, 'findById', async () => quiz);
  t.mock.method(Enrollment, 'exists', async () => true);
  t.mock.method(QuizAttempt, 'findOne', async () => null);
  t.mock.method(QuizAttempt, 'create', async values => ({ ...values, _id: new mongoose.Types.ObjectId(), __v: 0 }));
  const res = response();

  await startTimedAttempt(request(), res, error => { throw error; });

  const attempt = res.data.attempt;
  assert.equal(res.statusCode, 201);
  assert.equal(Date.parse(attempt.expiresAt) - Date.parse(attempt.startedAt), 60_000);
  assert.equal('correctAnswers' in attempt, false);
  assert.deepEqual(attempt.answers, [-1]);
});

test('starting again reuses the active attempt rather than resetting its deadline', async t => {
  const active = timedAttempt({ expiresAt: new Date(Date.now() + 20_000), durationMinutes: 1 });
  t.mock.method(Quiz, 'findById', async () => ({ ...quiz, durationMinutes: 30 }));
  t.mock.method(Enrollment, 'exists', async () => true);
  t.mock.method(QuizAttempt, 'findOne', async () => active);
  const create = t.mock.method(QuizAttempt, 'create', async () => assert.fail('must reuse active attempt'));
  const res = response();

  await startTimedAttempt(request(), res, error => { throw error; });

  assert.equal(res.data.attempt.id, String(active._id));
  assert.equal(res.data.attempt.expiresAt, active.expiresAt);
  assert.equal(create.mock.callCount(), 0);
});

test('a student who is not enrolled cannot start the timed attempt', async t => {
  t.mock.method(Quiz, 'findById', async () => quiz);
  t.mock.method(Enrollment, 'exists', async () => false);
  const create = t.mock.method(QuizAttempt, 'create', async () => assert.fail('unauthorized start must not create an attempt'));
  let caught;

  await startTimedAttempt(request(), response(), error => { caught = error; });

  assert.equal(caught.statusCode, 403);
  assert.equal(create.mock.callCount(), 0);
});

test('expired answer saves finalize using the last saved answer and reject modifications', async t => {
  const expired = timedAttempt({
    answers: [1],
    expiresAt: new Date(Date.now() - 1000)
  });
  const submitted = {
    ...expired,
    score: 1,
    feedback: [{ selectedAnswer: 1, correctAnswer: 1, isCorrect: true }],
    attemptStatus: 'SUBMITTED',
    submittedAt: new Date(),
    autoSubmitted: true,
    __v: 1
  };
  t.mock.method(Quiz, 'findById', async () => quiz);
  t.mock.method(Enrollment, 'exists', async () => true);
  t.mock.method(QuizAttempt, 'findOne', async () => expired);
  let updateCalls = 0;
  t.mock.method(QuizAttempt, 'findOneAndUpdate', async (filter, update) => {
    updateCalls += 1;
    if (updateCalls === 1) return null;
    assert.equal(filter.attemptStatus, 'IN_PROGRESS');
    assert.ok(filter.expiresAt.$lte);
    assert.deepEqual(update.$set.answers, [1]);
    return submitted;
  });
  t.mock.method(Certificate, 'findOne', async () => ({ certificateId: 'LW-EXISTING' }));
  let caught;

  await saveTimedAnswers(request({
    params: { quizId: String(quizId), attemptId: String(expired._id) },
    body: { answers: [0] }
  }), response(), error => { caught = error; });

  assert.equal(caught.statusCode, 409);
  assert.match(caught.message, /time has expired/i);
  assert.equal(updateCalls, 2);
});

test('repeated timed submission returns the existing result without creating another attempt', async t => {
  const submitted = timedAttempt({
    attemptStatus: 'SUBMITTED',
    answers: [1],
    score: 1,
    feedback: [{ selectedAnswer: 1, correctAnswer: 1, isCorrect: true }],
    submittedAt: new Date(),
    autoSubmitted: false
  });
  t.mock.method(Quiz, 'findById', async () => quiz);
  t.mock.method(Enrollment, 'exists', async () => true);
  t.mock.method(QuizAttempt, 'findOne', async () => submitted);
  t.mock.method(Certificate, 'findOne', async () => ({ certificateId: 'LW-EXISTING' }));
  const res = response();

  await submitTimedAttempt(request({
    params: { quizId: String(quizId), attemptId: String(submitted._id) },
    body: { automatic: false }
  }), res, error => { throw error; });

  assert.equal(res.statusCode, 200);
  assert.equal(res.data.attempt.id, String(submitted._id));
  assert.equal(res.data.attempt.score, 1);
});
