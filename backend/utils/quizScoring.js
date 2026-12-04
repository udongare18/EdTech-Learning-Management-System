import AppError from './AppError.js';

export function scoreQuiz(questions, answers, { allowUnanswered = false } = {}) {
  if (!Array.isArray(answers) || answers.length !== questions.length ||
      answers.some((answer, index) => {
        if (allowUnanswered && answer === -1) return false;
        return !Number.isInteger(answer) || answer < 0 || answer >= questions[index].options.length;
      })) {
    throw new AppError('Submit one valid answer for every question.', 400);
  }

  const feedback = questions.map((question, index) => ({
    selectedAnswer: answers[index],
    correctAnswer: question.correctAnswer,
    isCorrect: answers[index] === question.correctAnswer
  }));
  const score = feedback.reduce((total, answer) => total + Number(answer.isCorrect), 0);

  return { score, total: questions.length, percentage: Math.round(score / questions.length * 100), feedback };
}
