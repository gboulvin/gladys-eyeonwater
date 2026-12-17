import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG, hasCredentials } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps user values, coerces numbers and trims the email', () => {
  const config = normalizeConfig({
    hostname: 'eyeonwater.ca',
    username: ' me@example.com ',
    password: 'pw',
    poll_frequency: '1800',
  });
  assert.equal(config.hostname, 'eyeonwater.ca');
  assert.equal(config.username, 'me@example.com');
  assert.equal(config.poll_frequency, 1800);
});

test('an unknown hostname falls back to the default portal', () => {
  assert.equal(normalizeConfig({ hostname: 'evil.example' }).hostname, 'eyeonwater.com');
});

test('hasCredentials needs both the email and the password', () => {
  assert.equal(hasCredentials(normalizeConfig()), false);
  assert.equal(hasCredentials(normalizeConfig({ username: 'a@b.c' })), false);
  assert.equal(hasCredentials(normalizeConfig({ username: 'a@b.c', password: 'x' })), true);
});
