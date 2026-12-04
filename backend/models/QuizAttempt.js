import mongoose from 'mongoose';

const quizAttemptSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
  answers: { type: [Number], required: true },
  questionSnapshot: [{
    prompt: { type: String, required: true },
    options: { type: [String], required: true }
  }],
  feedback: [{
    selectedAnswer: { type: Number, required: true },
    correctAnswer: { type: Number, required: true },
    isCorrect: { type: Boolean, required: true }
  }],
  correctAnswers: { type: [Number], default: undefined },
  score: { type: Number, required() { return this.attemptStatus !== 'IN_PROGRESS'; } },
  total: { type: Number, required: true },
  attemptStatus: { type: String, enum: ['IN_PROGRESS', 'SUBMITTED'], default: 'SUBMITTED' },
  startedAt: Date,
  expiresAt: Date,
  submittedAt: Date,
  durationMinutes: Number,
  autoSubmitted: { type: Boolean, default: false }
}, { timestamps: true });

quizAttemptSchema.index({ student: 1, createdAt: -1 });
quizAttemptSchema.index({ student: 1, quiz: 1, createdAt: -1 });
quizAttemptSchema.index(
  { student: 1, quiz: 1 },
  { unique: true, partialFilterExpression: { attemptStatus: 'IN_PROGRESS' } }
);
export default mongoose.model('QuizAttempt', quizAttemptSchema);
