import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  published: { type: Boolean, default: true }
}, { timestamps: true });

courseSchema.index({ published: 1, category: 1, createdAt: -1 });
courseSchema.index({ updatedAt: -1 });
export default mongoose.model('Course', courseSchema);
