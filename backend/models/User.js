import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { isPasswordValid, isValidEmail, isValidName } from '../utils/registrationValidation.js';
const validEmail = /^(?=.{1,254}$)(?!.*\.\.)[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])$/;

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    validate: { validator: isValidName, message: 'Please enter a valid full name.' }
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
    validate: { validator: isValidEmail, message: 'Please enter a valid email address.' }
  },
  password: {
    type: String,
    required: true,
    select: false,
    validate: {
      validator(value) { return !this.isNew || isPasswordValid(value); },
      message: 'Password must meet all the specified requirements.'
    }
  },
  role: { type: String, enum: ['ADMIN', 'STUDENT'], default: 'STUDENT' }
}, { timestamps: true });

userSchema.pre('save', async function hashPassword() {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.password);
};

export default mongoose.model('User', userSchema);
