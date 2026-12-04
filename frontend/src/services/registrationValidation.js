const NAME_TOKEN = String.raw`(?:\p{L}[\p{L}\p{M}]*(?:[-'\u2019]\p{L}[\p{L}\p{M}]*)*\.?|(?:\p{L}\.)+)`;
const NAME_PATTERN = new RegExp(`^(?:${NAME_TOKEN})(?:\\s+(?:${NAME_TOKEN}))*$`, 'u');
const EMAIL_PATTERN = /^(?=.{1,254}$)(?!.*\.\.)[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;

export function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_PATTERN.test(email.trim().toLowerCase());
}

export function getRegistrationErrors(values) {
  const errors = {};
  const name = values.name.trim();
  const email = values.email.trim();

  if (!name) errors.name = 'Full name is required.';
  else if (Array.from(name).length < 2) errors.name = 'Full name must contain at least 2 characters.';
  else if (Array.from(name).length > 100 || !NAME_PATTERN.test(name)) errors.name = 'Please enter a valid full name.';

  if (!email) errors.email = 'Email address is required.';
  else if (!isValidEmail(email)) errors.email = 'Please enter a valid email address.';

  if (!values.password) errors.password = 'Password is required.';
  else if (!isPasswordValid(values.password)) errors.password = 'Password must meet all the specified requirements.';

  if (!values.confirmPassword) errors.confirmPassword = 'Please confirm your password.';
  else if (values.confirmPassword !== values.password) errors.confirmPassword = 'Passwords do not match.';

  if (!values.role) errors.role = 'Please select a valid account type.';
  else if (values.role !== 'STUDENT' && values.role !== 'ADMIN') errors.role = 'Please select a valid account type.';

  if (values.role === 'ADMIN' && !values.adminInviteCode.trim()) {
    errors.adminInviteCode = 'Instructor invitation code is required.';
  }

  return errors;
}

export function isPasswordValid(password) {
  return Array.from(password).length >= 8 &&
    new TextEncoder().encode(password).length <= 72 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9\s]/.test(password);
}

export const passwordRequirements = [
  { label: 'At least 8 characters', test: value => Array.from(value).length >= 8 && new TextEncoder().encode(value).length <= 72 },
  { label: 'One uppercase letter', test: value => /[A-Z]/.test(value) },
  { label: 'One lowercase letter', test: value => /[a-z]/.test(value) },
  { label: 'One number', test: value => /\d/.test(value) },
  { label: 'One special character', test: value => /[^A-Za-z0-9\s]/.test(value) }
];
