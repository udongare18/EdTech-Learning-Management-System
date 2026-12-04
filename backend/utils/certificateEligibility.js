export function evaluateCertificateEligibility({
  enrolled,
  lessons,
  completedLessonIds,
  quizzes,
  attempts
}) {
  const requirements = [];
  const completedIds = new Set(completedLessonIds.map(String));

  if (!enrolled) requirements.push('Enroll in this course.');
  if (!lessons.length && !quizzes.length) requirements.push('Course content must be added before a certificate can be earned.');

  const incompleteLessons = lessons.filter(lesson => !completedIds.has(String(lesson._id)));
  if (incompleteLessons.length) {
    requirements.push(`Complete all lessons (${lessons.length - incompleteLessons.length} of ${lessons.length} complete).`);
  }

  const unpassedQuizzes = quizzes.filter(quiz => !attempts.some(attempt =>
    String(attempt.quiz) === String(quiz._id) &&
    attempt.total > 0 &&
    Math.round(attempt.score / attempt.total * 100) >= quiz.passingPercentage
  ));
  for (const quiz of unpassedQuizzes) {
    requirements.push(`Pass "${quiz.title}" with at least ${quiz.passingPercentage}%.`);
  }

  return { eligible: requirements.length === 0, requirements };
}
