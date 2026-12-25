import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSnowCrunchParams, MELODY_NOTES } from '../js/audio.js';
import { computeSnowGrooveMetrics } from '../js/snow-writer.js';

test('test_snow_crunch_silence_at_rest_and_monotonic_frequency', () => {
  const rest = computeSnowCrunchParams(0);
  assert.equal(rest.gain, 0);

  const slow = computeSnowCrunchParams(0.25);
  const fast = computeSnowCrunchParams(2.2);
  assert.ok(slow.gain > 0 && fast.gain >= slow.gain);
  assert.ok(fast.freqHz > slow.freqHz);
  assert.ok(slow.freqHz >= 1100 && fast.freqHz <= 4600);
  assert.ok(MELODY_NOTES.length >= 16);
});

test('test_snow_groove_tapers_smoothly_with_speed', () => {
  const slowPress = computeSnowGrooveMetrics(0.1);
  const fastFlick = computeSnowGrooveMetrics(2.8);
  assert.ok(slowPress.width > fastFlick.width);
  assert.ok(fastFlick.width >= 4 && slowPress.width <= 24);
  assert.ok(fastFlick.sprayCount >= slowPress.sprayCount);
});
