import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBackup, serializeBackup } from '../web/backup.js';

const sample = [{
  id: 'id-1', name: 'جنگجو', type: 'game', status: 'pending_provider',
  publicIp: null, endpoint: null, clientSecret: 'test-secret',
  clientCount: 0, createdAt: '2026-12-31T10:00:00.000Z'
}];

test('exports and restores a versioned backup without changing connection identity', () => {
  const restored = parseBackup(serializeBackup(sample));
  assert.equal(restored.length, 1);
  assert.equal(restored[0].id, 'id-1');
  assert.equal(restored[0].name, 'جنگجو');
  assert.equal(restored[0].clientSecret, 'test-secret');
});

test('rejects unknown backup formats and unsupported types', () => {
  assert.throws(() => parseBackup('{"version":99,"connections":[]}'));
  const invalid = JSON.stringify({ format: 'connection-center-backup', version: 1, connections: [{ ...sample[0], type: 'mail' }] });
  assert.throws(() => parseBackup(invalid));
});

test('rejects duplicate IDs and oversized backups', () => {
  const duplicate = JSON.stringify({ format: 'connection-center-backup', version: 1, connections: [...sample, ...sample] });
  assert.throws(() => parseBackup(duplicate));
  const oversized = JSON.stringify({ format: 'connection-center-backup', version: 1, connections: Array(501).fill(sample[0]) });
  assert.throws(() => parseBackup(oversized));
});
