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

test('AC-8 cancellation frees a registration slot', async () => {
  const pool = {
    async query() {
      return { rowCount: 1, rows: [] };
    },
  };

  const { cancelRegistration } = require('../services/registrations');
  const result = await cancelRegistration(pool, 12, 34);

  assert.deepEqual(result, {
    eventId: 12,
    userId: 34,
    cancelled: true,
  });
});

test('AC-7 register_event MCP rule refuses a full event', async () => {
  const fullEventPool = {
    async query() {
      return {
        rows: [{
          id: 12,
          capacity: 1,
          registered_count: 1,
        }],
      };
    },
  };

  await assert.rejects(
    registerForEvent(fullEventPool, 12, 34),
    (error) => error.code === 'EVENT_FULL'
  );
});
