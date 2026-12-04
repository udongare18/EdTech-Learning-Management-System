import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Certificate from '../models/Certificate.js';
import { getCertificate } from '../controllers/certificateController.js';

test('student certificate lookup is scoped to the authenticated student', async t => {
  const studentId = new mongoose.Types.ObjectId();
  const certificateId = 'LW-1234567890ABCDEF12';
  const findOne = t.mock.method(Certificate, 'findOne', async filter => {
    assert.equal(filter.certificateId, certificateId);
    assert.equal(filter.student, studentId);
    return null;
  });
  let caught;
  await getCertificate({
    params: { certificateId },
    user: { _id: studentId }
  }, {}, error => { caught = error; });

  assert.equal(findOne.mock.callCount(), 1);
  assert.equal(caught.statusCode, 404);
  assert.equal(caught.message, 'Certificate not found.');
});
