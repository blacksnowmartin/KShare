const test = require('node:test');
const assert = require('node:assert/strict');

const { sanitizeFilename, sortFilesByNewest, getLocalIPv4 } = require('../server');

test('sanitizeFilename strips traversal attempts and keeps the base name safe', () => {
  assert.equal(sanitizeFilename('../../secret/../report.txt'), 'report.txt');
  assert.equal(sanitizeFilename('..\\weird?.png'), 'weird_.png');
});

test('sortFilesByNewest orders newest uploads first', () => {
  const files = [
    { filename: 'older.txt', uploadedAt: '2024-01-01T00:00:00.000Z' },
    { filename: 'newer.txt', uploadedAt: '2024-01-02T00:00:00.000Z' },
    { filename: 'middle.txt', uploadedAt: '2024-01-01T12:00:00.000Z' }
  ];

  const sorted = sortFilesByNewest(files);
  assert.deepEqual(sorted.map(file => file.filename), ['newer.txt', 'middle.txt', 'older.txt']);
});

test('getLocalIPv4 returns an IPv4-like address or a safe localhost fallback', () => {
  const address = getLocalIPv4();
  assert.ok(address === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(address));
});
