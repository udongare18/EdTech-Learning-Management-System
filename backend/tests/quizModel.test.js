import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';

const course = new mongoose.Types.ObjectId();

test('quiz model accepts a valid question set', async () => {
  const quiz = new Quiz({
    course,
    title: 'Foundations',
    questions: [{ prompt: 'Choose one', options: ['First', 'Second'], correctAnswer: 1 }]
  });
  await assert.doesNotReject(quiz.validate());
});

test('quiz model rejects a correct answer outside the option list', async () => {
  const quiz = new Quiz({
    course,
    title: 'Foundations',
    questions: [{ prompt: 'Choose one', options: ['First', 'Second'], correctAnswer: 2 }]
  });
  await assert.rejects(quiz.validate(), /Correct answer must point to an existing option/);
});

test('quiz model rejects empty answer options', async () => {
  const quiz = new Quiz({
    course,
    title: 'Foundations',
    questions: [{ prompt: 'Choose one', options: ['First', ' '], correctAnswer: 0 }]
  });
  await assert.rejects(quiz.validate(), /at least two non-empty options/);
});

test('existing quiz data defaults to untimed with a 60 percent passing threshold', async () => {
  const quiz = new Quiz({
    course,
    title: 'Existing quiz',
    questions: [{ prompt: 'Choose one', options: ['First', 'Second'], correctAnswer: 1 }]
  });
  await assert.doesNotReject(quiz.validate());
  assert.equal(quiz.durationMinutes, null);
  assert.equal(quiz.passingPercentage, 60);
});

test('quiz accepts duration boundaries and rejects invalid durations or pass percentages', async () => {
  const makeQuiz = (durationMinutes, passingPercentage = 60) => new Quiz({
    course,
    title: 'Timed quiz',
    durationMinutes,
    passingPercentage,
    questions: [{ prompt: 'Choose one', options: ['First', 'Second'], correctAnswer: 1 }]
  });
  await assert.doesNotReject(makeQuiz(1).validate());
  await assert.doesNotReject(makeQuiz(180).validate());
  for (const duration of [0, 1.5, 181]) {
    await assert.rejects(makeQuiz(duration).validate());
  }
  await assert.rejects(makeQuiz(10, 101).validate());
});

test('timed in-progress attempts preserve answers without requiring a score', async () => {
  const attempt = new QuizAttempt({
    student: new mongoose.Types.ObjectId(),
    quiz: new mongoose.Types.ObjectId(),
    answers: [1, -1],
    questionSnapshot: [
      { prompt: 'First?', options: ['A', 'B'] },
      { prompt: 'Second?', options: ['A', 'B'] }
    ],
    correctAnswers: [1, 0],
    feedback: [],
    total: 2,
    attemptStatus: 'IN_PROGRESS',
    startedAt: new Date(),
    expiresAt: new Date(Date.now() + 60_000),
    durationMinutes: 1
  });
  await assert.doesNotReject(attempt.validate());
  assert.equal(attempt.score, undefined);
  assert.equal(attempt.answers[1], -1);
});

test('timed attempts declare one active attempt per student and quiz', () => {
  assert.ok(QuizAttempt.schema.indexes().some(([keys, options]) =>
    keys.student === 1 && keys.quiz === 1 &&
    options.unique === true &&
    options.partialFilterExpression?.attemptStatus === 'IN_PROGRESS'
  ));
});
