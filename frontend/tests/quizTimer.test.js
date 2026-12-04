import test from 'node:test';
import assert from 'node:assert/strict';
import { formatRemainingTime, remainingSeconds, serverClockOffset } from '../src/services/quizTimer.js';

test('remaining time is derived from the server expiry and server clock offset', () => {
  const offset = serverClockOffset('2026-12-04T10:00:00.000Z', 1000);
  assert.equal(remainingSeconds('2026-12-04T10:01:00.000Z', offset, 1000), 60);
  assert.equal(remainingSeconds('2026-12-04T10:01:00.000Z', offset, 61000), 0);
});

test('countdown formats minutes and seconds without going negative', () => {
  assert.equal(formatRemainingTime(300), '05:00');
  assert.equal(formatRemainingTime(59), '00:59');
  assert.equal(formatRemainingTime(-5), '00:00');
  assert.equal(formatRemainingTime(10800), '180:00');
});

test('invalid expiration timestamp safely produces an expired display', () => {
  assert.equal(remainingSeconds('not-a-date'), 0);
});
