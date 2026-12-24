const test = require('node:test');
const assert = require('node:assert/strict');

const { analyzePoster } = require('../services/poster');

test('AC-6 missing API key returns a manual-entry fallback', async () => {
  const result = await analyzePoster({
    posterImage: { mimeType: 'image/jpeg', data: 'fake' },
    apiKey: '',
  });
  assert.equal(result.title, '');
  assert.equal(result.date, '');
  assert.match(result.note, /manual/i);
});

test('AC-6 provider failure returns a manual-entry fallback with a fake client', async () => {
  const result = await analyzePoster({
    posterImage: { mimeType: 'image/jpeg', data: 'fake' },
    apiKey: 'fake-key',
    fetchImpl: async () => ({ ok: false }),
  });
  assert.equal(result.location, '');
  assert.match(result.note, /manually/i);
});
