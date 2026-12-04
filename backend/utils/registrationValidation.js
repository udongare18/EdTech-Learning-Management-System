import { timingSafeEqual } from 'node:crypto';
import AppError from './AppError.js';

const NAME_TOKEN = String.raw`(?:\p{L}[\p{L}\p{M}]*(?:[-'\u2019]\p{L}[\p{L}\p{M}]*)*\.?|(?:\p{L}\.)+)`;
const NAME_PATTERN = new RegExp(`^(?:${NAME_TOKEN})(?:\\s+(?:${NAME_TOKEN}))*$`, 'u');
const EMAIL_PATTERN = /^(?=.{1,254}$)(?!.*\.\.)[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;
const MAX_PASSWORD_BYTES = 72;

export function isValidName(name) {
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  return Array.from(trimmedName).length >= 2 && Array.from(trimmedName).length <= 100 && NAME_PATTERN.test(trimmedName);
}

export function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_PATTERN.test(email.trim().toLowerCase());
}

export function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

export function getRegistrationErrors(input = {}, configuredInviteCode = '') {
  const { name, email, password, confirmPassword, role, adminInviteCode } = input || {};
  const errors = {};
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  const normalizedEmail = typeof email === 'string' ? normalizeEmail(email) : '';

  if (!trimmedName) {
    errors.name = 'Full name is required.';
  } else {
    const nameLength = Array.from(trimmedName).length;
    if (nameLength < 2) errors.name = 'Full name must contain at least 2 characters.';
    else if (nameLength > 100 || !NAME_PATTERN.test(trimmedName)) errors.name = 'Please enter a valid full name.';
  }

  if (!normalizedEmail) errors.email = 'Email address is required.';
  else if (!isValidEmail(normalizedEmail)) errors.email = 'Please enter a valid email address.';

  if (typeof password !== 'string' || password.length === 0) {
    errors.password = 'Password is required.';
  } else if (!isPasswordValid(password)) {
    errors.password = 'Password must meet all the specified requirements.';
  }

  if (typeof confirmPassword !== 'string' || confirmPassword.length === 0) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (typeof password === 'string' && confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (role !== 'STUDENT' && role !== 'ADMIN') errors.role = 'Please select a valid account type.';

  if (role === 'ADMIN') {
    if (typeof adminInviteCode !== 'string' || !adminInviteCode.trim()) {
      errors.adminInviteCode = 'Instructor invitation code is required.';
    } else if (!matchesInviteCode(adminInviteCode, configuredInviteCode)) {
      errors.adminInviteCode = 'Invalid instructor invitation code.';
    }
  }

  return errors;
}

export function isPasswordValid(password) {
  return typeof password === 'string' &&
    Array.from(password).length >= 8 &&
    Buffer.byteLength(password, 'utf8') <= MAX_PASSWORD_BYTES &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9\s]/.test(password);
}

function matchesInviteCode(providedCode, configuredCode) {
  if (typeof configuredCode !== 'string' || !configuredCode) return false;
  const provided = Buffer.from(providedCode);
  const configured = Buffer.from(configuredCode);
  return provided.length === configured.length && timingSafeEqual(provided, configured);
}

export function validateRegistration(input, configuredInviteCode) {
  const errors = getRegistrationErrors(input, configuredInviteCode);
  if (Object.keys(errors).length) {
    const firstError = Object.values(errors)[0];
    throw new AppError(firstError, firstError === 'Invalid instructor invitation code.' ? 403 : 400);
  }
}
