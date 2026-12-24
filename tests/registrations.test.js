const test = require('node:test');
const assert = require('node:assert/strict');

const { registerForEvent } = require('../services/registrations');

test('AC-2 refuses a full event with This event is full', async () => {
  const fullEventPool = {
    async query() {
      return {
        rows: [{
          id: 12,
          capacity: 2,
          registered_count: 2,
        }],
      };
    },
  };

  await assert.rejects(
    registerForEvent(fullEventPool, 12, 34),
    (error) => error.message === 'This event is full'
  );
});
