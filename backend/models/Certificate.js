import mongoose from 'mongoose';

const certificateSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  certificateId: { type: String, required: true, unique: true, trim: true },
  studentName: { type: String, required: true, trim: true },
  courseName: { type: String, required: true, trim: true },
  instructorName: { type: String, default: '', trim: true },
  completedAt: { type: Date, required: true },
  issuedAt: { type: Date, required: true }
}, { timestamps: true });

certificateSchema.index({ student: 1, course: 1 }, { unique: true });
certificateSchema.index({ student: 1, issuedAt: -1 });

export default mongoose.model('Certificate', certificateSchema);
