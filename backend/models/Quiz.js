import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  prompt: { type: String, required: true, trim: true },
  options: {
    type: [String],
    validate: {
      validator: value => value.length >= 2 && value.every(option => typeof option === 'string' && option.trim()),
      message: 'Each question needs at least two non-empty options.'
    }
  },
  correctAnswer: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator(value) { return value < this.options.length; },
      message: 'Correct answer must point to an existing option.'
    }
  }
}, { _id: true });

const quizSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  title: { type: String, required: true, trim: true },
  questions: { type: [questionSchema], validate: value => value.length > 0 },
  durationMinutes: {
    type: Number,
    default: null,
    min: 1,
    max: 180,
    validate: {
      validator: value => value === null || Number.isInteger(value),
      message: 'Quiz duration must be a whole number of minutes.'
    }
  },
  passingPercentage: { type: Number, default: 60, min: 1, max: 100, validate: Number.isInteger }
}, { timestamps: true });

export default mongoose.model('Quiz', quizSchema);
