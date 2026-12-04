import test from 'node:test';
import assert from 'node:assert/strict';
import { getRegistrationErrors, isPasswordValid, normalizeEmail, validateRegistration } from '../utils/registrationValidation.js';
import { getRegistrationErrors as getFrontendRegistrationErrors } from '../../frontend/src/services/registrationValidation.js';

const validStudent = {
  name: '  Zoë O’Neil  ',
  email: '  learner@company.example  ',
  password: 'StrongPass9!',
  confirmPassword: 'StrongPass9!',
  role: 'STUDENT',
  adminInviteCode: ''
};

test('accepts and normalizes a valid Unicode student registration without an invite code', () => {
  assert.deepEqual(getRegistrationErrors(validStudent), {});
  assert.equal(normalizeEmail(validStudent.email), 'learner@company.example');
  assert.doesNotThrow(() => validateRegistration(validStudent, 'server-only-code'));
});

test('returns required and minimum-length full-name messages', () => {
  assert.equal(getRegistrationErrors({ ...validStudent, name: '   ' }).name, 'Full name is required.');
  assert.equal(getRegistrationErrors({ ...validStudent, name: ' A ' }).name, 'Full name must contain at least 2 characters.');
});

test('accepts supported punctuation and rejects numeric or unsupported names', () => {
  for (const name of ['Jean-Luc Picard', "O'Connor", 'Anne-Marie St. John', '李 小龍']) {
    assert.equal(getRegistrationErrors({ ...validStudent, name }).name, undefined, name);
  }
  for (const name of ['12345', 'Name_One', 'Name@Home', 'First  Last!']) {
    assert.equal(getRegistrationErrors({ ...validStudent, name }).name, 'Please enter a valid full name.', name);
  }
});

test('validates required and malformed email addresses', () => {
  assert.equal(getRegistrationErrors({ ...validStudent, email: ' ' }).email, 'Email address is required.');
  for (const email of ['user', 'user@', '@gmail.com', 'user@gmail', 'user@@gmail.com', 'user name@gmail.com', 'user..name@gmail.com']) {
    assert.equal(getRegistrationErrors({ ...validStudent, email }).email, 'Please enter a valid email address.', email);
  }
  for (const email of ['Student+tag@campus.edu', 'First.Last@company.co', 'user_name@dept.example.org']) {
    assert.equal(getRegistrationErrors({ ...validStudent, email }).email, undefined, email);
  }
});

test('enforces password complexity and bcrypt input byte limit', () => {
  assert.equal(getRegistrationErrors({ ...validStudent, password: '' }).password, 'Password is required.');
  for (const password of ['password!', 'Password1', 'Password!', 'password1!', 'Aa1!sho', `${'A'.repeat(70)}a1!`]) {
    assert.equal(isPasswordValid(password), false, password.slice(0, 15));
  }
  assert.equal(isPasswordValid('ValidPass9!'), true);
  assert.equal(getRegistrationErrors({ ...validStudent, password: 'weakpass1!' }).password, 'Password must meet all the specified requirements.');
});

test('requires a matching confirmation password', () => {
  assert.equal(getRegistrationErrors({ ...validStudent, confirmPassword: '' }).confirmPassword, 'Please confirm your password.');
  assert.equal(getRegistrationErrors({ ...validStudent, confirmPassword: 'Different9!' }).confirmPassword, 'Passwords do not match.');
  assert.equal(getRegistrationErrors(validStudent).confirmPassword, undefined);
});

test('accepts only supported account types', () => {
  assert.equal(getRegistrationErrors({ ...validStudent, role: '' }).role, 'Please select a valid account type.');
  assert.equal(getRegistrationErrors({ ...validStudent, role: 'SUPERADMIN' }).role, 'Please select a valid account type.');
});

test('requires a valid instructor invite code without exposing its configured value', () => {
  const instructor = { ...validStudent, role: 'ADMIN' };
  assert.equal(getRegistrationErrors(instructor, 'secret-code').adminInviteCode, 'Instructor invitation code is required.');
  assert.equal(getRegistrationErrors({ ...instructor, adminInviteCode: 'wrong' }, 'secret-code').adminInviteCode, 'Invalid instructor invitation code.');
  assert.doesNotThrow(() => validateRegistration({ ...instructor, adminInviteCode: 'secret-code' }, 'secret-code'));
});

test('registration complexity is validated independently of legacy login passwords', () => {
  assert.equal(isPasswordValid('legacy123'), false);
  assert.equal(getRegistrationErrors({ ...validStudent, password: 'legacy123', confirmPassword: 'legacy123' }).password, 'Password must meet all the specified requirements.');
});

test('frontend validation mirrors backend field and password rules', () => {
  assert.deepEqual(getFrontendRegistrationErrors(validStudent), {});
  assert.equal(getFrontendRegistrationErrors({ ...validStudent, name: 'Anne-Marie St. John' }).name, undefined);
  assert.equal(getFrontendRegistrationErrors({ ...validStudent, email: 'Student@Company.co' }).email, undefined);
  assert.equal(getFrontendRegistrationErrors({ ...validStudent, password: 'A'.repeat(70) + 'a1!' }).password, 'Password must meet all the specified requirements.');
});
