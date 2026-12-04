import test from 'node:test';
import assert from 'node:assert/strict';
import { certificateFilename, createCertificatePdf } from '../src/services/certificatePdf.js';

const certificate = {
  studentName: 'Asha Iyer',
  courseName: 'JavaScript Foundations',
  instructorName: 'Taylor Morgan',
  completedAt: '2026-12-04T10:00:00.000Z',
  certificateId: 'LW-1234567890ABCDEF12'
};

test('certificate filename is meaningful and safe for common filesystems', () => {
  assert.equal(certificateFilename(certificate.courseName), 'Learnwell-Certificate-JavaScript-Foundations.pdf');
  assert.equal(certificateFilename('  '), 'Learnwell-Certificate-Course.pdf');
});

test('certificate PDF is a single landscape A4 document containing certificate identity', async () => {
  const pdf = await createCertificatePdf(certificate);
  assert.ok(Math.abs(pdf.internal.pageSize.getWidth() - 297) < 0.1);
  assert.ok(Math.abs(pdf.internal.pageSize.getHeight() - 210) < 0.1);
  const output = pdf.output();
  assert.ok(output.startsWith('%PDF-'));
  assert.ok(output.includes('Asha Iyer'));
  assert.ok(output.includes('JavaScript Foundations'));
  assert.ok(output.includes(certificate.certificateId));
});
