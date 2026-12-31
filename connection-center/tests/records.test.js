import test from 'node:test';
import assert from 'node:assert/strict';
import { createConnection, isConnectionType, normalizeName } from '../src/records.js';

test('creates an independent connection with no invented public IP', () => {
  const item = createConnection({ name: 'بازی آزمایشی', type: 'game' }, () => 'fixed-id', () => 'fixed-secret');
  assert.equal(item.id, 'fixed-id');
  assert.equal(item.name, 'بازی آزمایشی');
  assert.equal(item.type, 'game');
  assert.equal(item.status, 'pending_provider');
  assert.equal(item.publicIp, null);
  assert.equal(item.clientSecret, 'fixed-secret');
});

test('rejects unsupported service types', () => {
  assert.equal(isConnectionType('vpn'), true);
  assert.equal(isConnectionType('mail'), false);
  assert.throws(() => createConnection({ name: 'Test', type: 'mail' }));
});

test('normalizes and validates names', () => {
  assert.equal(normalizeName('  My Game  '), 'My Game');
  assert.throws(() => normalizeName('   '));
  assert.throws(() => normalizeName('x'.repeat(81)));
});
