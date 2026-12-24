const test = require('node:test');
const assert = require('node:assert/strict');

const {
  getRegistrationViewState,
  loadRegistrations,
} = require('../public/registrations-ui');

test('AC-9 registration UI displays loading while registrations are requested', () => {
  const state = getRegistrationViewState('loading');
  assert.deepEqual(state, {
    kind: 'loading',
    message: 'Loading registrations...',
  });
});

test('AC-10 registration UI displays empty when there are no registrations', () => {
  const state = getRegistrationViewState('success', []);
  assert.deepEqual(state, {
    kind: 'empty',
    message: 'No registrations yet.',
  });
});

test('AC-11 registration UI displays an error when loading fails', async () => {
  let state;
  await loadRegistrations(
    async () => {
      throw new Error('Registration request failed');
    },
    (nextState) => {
      state = nextState;
    }
  );

  assert.deepEqual(state, {
    kind: 'error',
    message: 'Registration request failed',
  });
});
