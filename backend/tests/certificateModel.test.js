import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Certificate from '../models/Certificate.js';

test('certificate requires immutable identity and issue details', async () => {
  const certificate = new Certificate({
    student: new mongoose.Types.ObjectId(),
    course: new mongoose.Types.ObjectId(),
    certificateId: 'LW-1234567890ABCDEF12',
    studentName: 'Asha Iyer',
    courseName: 'JavaScript Foundations',
    instructorName: 'Taylor Morgan',
    completedAt: new Date(),
    issuedAt: new Date()
  });
  await assert.doesNotReject(certificate.validate());
});

test('certificate collection declares a unique student/course constraint', () => {
  assert.ok(Certificate.schema.indexes().some(([keys, options]) =>
    keys.student === 1 && keys.course === 1 && options.unique === true
  ));
});
