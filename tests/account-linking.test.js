const test = require('node:test');
const assert = require('node:assert/strict');

const { linkVerifiedGoogleAccount } = require('../services/accounts');

test('AC-5 verified Google account links to the existing user without a duplicate', async () => {
  let insertCalls = 0;
  const pool = {
    async query(sql) {
      if (/INSERT/i.test(sql)) {
        insertCalls += 1;
      }
      return {
        rows: [{ id: 7, email: 'member@club.local', role: 'member' }],
      };
    },
  };

  const user = await linkVerifiedGoogleAccount(pool, {
    email: 'member@club.local',
    verified: true,
  });

  assert.equal(user.id, 7);
  assert.equal(insertCalls, 0);
});
