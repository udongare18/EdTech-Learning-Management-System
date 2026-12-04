import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreQuiz } from '../utils/quizScoring.js';

const questions = [
  { options: ['A', 'B', 'C'], correctAnswer: 1 },
  { options: ['True', 'False'], correctAnswer: 0 },
  { options: ['One', 'Two'], correctAnswer: 1 }
];

test('scores mixed correct and incorrect answers accurately', () => {
  const result = scoreQuiz(questions, [1, 1, 1]);
  assert.equal(result.score, 2);
  assert.equal(result.total, 3);
  assert.equal(result.percentage, 67);
  assert.deepEqual(result.feedback.map(item => item.isCorrect), [true, false, true]);
});

test('rejects incomplete answer sets', () => {
  assert.throws(() => scoreQuiz(questions, [1]), { statusCode: 400 });
});

test('rejects out-of-range answer indexes', () => {
  assert.throws(() => scoreQuiz(questions, [1, 2, 1]), { statusCode: 400 });
});

test('scores unanswered timed questions as incorrect without changing the untimed contract', () => {
  const result = scoreQuiz(questions, [1, -1, 1], { allowUnanswered: true });
  assert.equal(result.score, 2);
  assert.equal(result.feedback[1].isCorrect, false);
  assert.equal(result.feedback[1].selectedAnswer, -1);
  assert.throws(() => scoreQuiz(questions, [1, -1, 1]), { statusCode: 400 });
});
