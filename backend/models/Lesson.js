import mongoose from 'mongoose';

const lessonSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  title: { type: String, required: true, trim: true },
  content: { type: String, required: true },
  videoUrl: { type: String, trim: true, default: '' },
  order: { type: Number, min: 1, default: 1 }
}, { timestamps: true });

export default mongoose.model('Lesson', lessonSchema);
