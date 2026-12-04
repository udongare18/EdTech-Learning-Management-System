import asyncHandler from 'express-async-handler';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { normalizeEmail, validateRegistration } from '../utils/registrationValidation.js';

function createToken(user) {
  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}

function userResponse(user) {
  return { id: user._id, name: user.name, email: user.email, role: user.role };
}

export const register = asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const { name, email, password, confirmPassword, role, adminInviteCode } = body;
  validateRegistration(body, process.env.ADMIN_INVITE_CODE);
  const normalizedEmail = normalizeEmail(email);
  if (await User.exists({ email: normalizedEmail }).collation({ locale: 'en', strength: 2 })) {
    throw new AppError('An account with this email address already exists.', 409);
  }

  let user;
  try {
    user = await User.create({ name: name.trim(), email: normalizedEmail, password, role });
  } catch (error) {
    if (error.code === 11000) throw new AppError('An account with this email address already exists.', 409);
    throw error;
  }
  res.status(201).json({ token: createToken(user), user: userResponse(user) });
});

export const login = asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const { email, password } = body;
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    throw new AppError('Email and password are required.', 400);
  }
  const user = await User.findOne({ email: normalizeEmail(email) }).collation({ locale: 'en', strength: 2 }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw new AppError('Invalid email or password.', 401);
  res.json({ token: createToken(user), user: userResponse(user) });
});

export const currentUser = asyncHandler(async (req, res) => {
  res.json({ user: userResponse(req.user) });
});
