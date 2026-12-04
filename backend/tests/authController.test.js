import test from 'node:test';
import assert from 'node:assert/strict';
import User from '../models/User.js';
import { login, register } from '../controllers/authController.js';

const validRegistration = {
  name: '  Zoë O’Neil ',
  email: ' Learner@Company.co ',
  password: 'StrongPass9!',
  confirmPassword: 'StrongPass9!',
  role: 'STUDENT',
  adminInviteCode: ''
};

function invoke(handler, body) {
  return new Promise((resolve, reject) => {
    let statusCode = 200;
    const response = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(value) {
        resolve({ statusCode, value });
      }
    };
    handler({ body }, response, reject);
  });
}

function stub(target, name, replacement, t) {
  const original = target[name];
  target[name] = replacement;
  t.after(() => { target[name] = original; });
}

function setJwtSecret(t) {
  const original = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'registration-test-secret';
  t.after(() => {
    if (original === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = original;
  });
}

test('registers a validated student with normalized fields and no confirmation or invitation persisted', async t => {
  setJwtSecret(t);
  let created;
  stub(User, 'exists', () => ({
    collation(options) {
      assert.deepEqual(options, { locale: 'en', strength: 2 });
      return Promise.resolve(null);
    }
  }), t);
  stub(User, 'create', async fields => {
    created = fields;
    return { ...fields, _id: 'student-id' };
  }, t);

  const { statusCode, value } = await invoke(register, validRegistration);
  assert.equal(statusCode, 201);
  assert.equal(value.user.email, 'learner@company.co');
  assert.equal(value.user.name, 'Zoë O’Neil');
  assert.equal(value.user.role, 'STUDENT');
  assert.deepEqual(Object.keys(created).sort(), ['email', 'name', 'password', 'role']);
  assert.ok(value.token);
});

test('returns a case-insensitive duplicate email error without creating a user', async t => {
  let createCalled = false;
  stub(User, 'exists', () => ({
    collation: () => Promise.resolve({ _id: 'existing-id' })
  }), t);
  stub(User, 'create', async () => { createCalled = true; }, t);

  await assert.rejects(invoke(register, validRegistration), error => {
    assert.equal(error.statusCode, 409);
    assert.equal(error.message, 'An account with this email address already exists.');
    return true;
  });
  assert.equal(createCalled, false);
});

test('maps a duplicate-key race to the same registration error', async t => {
  stub(User, 'exists', () => ({ collation: () => Promise.resolve(null) }), t);
  stub(User, 'create', async () => { throw { code: 11000 }; }, t);

  await assert.rejects(invoke(register, validRegistration), error => {
    assert.equal(error.statusCode, 409);
    assert.equal(error.message, 'An account with this email address already exists.');
    return true;
  });
});

test('rejects invalid registration fields and instructor codes before querying or creating users', async t => {
  let queried = false;
  stub(User, 'exists', () => { queried = true; throw new Error('registration validation should happen first'); }, t);
  const cases = [
    [{ ...validRegistration, password: 'weakpass1!', confirmPassword: 'weakpass1!' }, 400, 'Password must meet all the specified requirements.'],
    [{ ...validRegistration, role: 'ROOT' }, 400, 'Please select a valid account type.'],
    [{ ...validRegistration, role: 'ADMIN', adminInviteCode: '' }, 400, 'Instructor invitation code is required.'],
    [{ ...validRegistration, role: 'ADMIN', adminInviteCode: 'incorrect' }, 403, 'Invalid instructor invitation code.']
  ];

  for (const [body, statusCode, message] of cases) {
    await assert.rejects(invoke(register, body), error => {
      assert.equal(error.statusCode, statusCode);
      assert.equal(error.message, message);
      return true;
    });
  }
  assert.equal(queried, false);
});

test('preserves login compatibility for an existing password that does not meet new registration policy', async t => {
  setJwtSecret(t);
  let queriedEmail;
  const legacyUser = {
    _id: 'legacy-id',
    name: 'Existing Learner',
    email: 'legacy@example.org',
    role: 'STUDENT',
    comparePassword: async password => password === 'legacy123'
  };
  stub(User, 'findOne', emailQuery => {
    queriedEmail = emailQuery;
    return {
      collation() { return this; },
      select: () => Promise.resolve(legacyUser)
    };
  }, t);

  const { statusCode, value } = await invoke(login, { email: ' LEGACY@EXAMPLE.ORG ', password: 'legacy123' });
  assert.equal(statusCode, 200);
  assert.deepEqual(queriedEmail, { email: 'legacy@example.org' });
  assert.equal(value.user.email, 'legacy@example.org');
  assert.ok(value.token);
});
