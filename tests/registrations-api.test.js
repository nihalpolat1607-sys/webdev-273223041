const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');

const { createRegistrationsRouter } = require('../routes/registrations');

async function startApi(registerForEventService) {
  const app = express();
  app.use((req, _res, next) => {
    if (req.header('x-test-user')) {
      req.session = {
        user: {
          id: Number(req.header('x-test-user')),
          role: req.header('x-test-role') || 'member',
        },
      };
    }
    next();
  });
  app.use(
    '/events',
    createRegistrationsRouter({
      pool: {},
      registerForEventService,
      listEventRegistrationsService: async () => [
        { id: 34, email: 'member@club.local' },
      ],
    })
  );

  const server = await new Promise((resolve) => {
    const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
  });
  const address = server.address();
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () => new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    }),
  };
}

test('AC-2 POST /events/:eventId/registrations returns 409 for a full event', async () => {
  const api = await startApi(async () => {
    const error = new Error('This event is full');
    error.code = 'EVENT_FULL';
    throw error;
  });

  try {
    const response = await fetch(`${api.baseUrl}/events/12/registrations`, {
      method: 'POST',
      headers: { 'x-test-user': '34' },
    });

    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), { error: 'This event is full' });
  } finally {
    await api.close();
  }
});

test('AC-4 POST /events/:eventId/registrations returns 409 for a duplicate', async () => {
  const api = await startApi(async () => {
    const error = new Error('Already registered');
    error.code = 'ALREADY_REGISTERED';
    throw error;
  });

  try {
    const response = await fetch(`${api.baseUrl}/events/12/registrations`, {
      method: 'POST',
      headers: { 'x-test-user': '34' },
    });

    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), {
      error: 'Already registered for this event',
    });
  } finally {
    await api.close();
  }
});

test('POST /events/:eventId/registrations requires authentication', async () => {
  const api = await startApi(async () => ({ eventId: 12, userId: 34 }));

  try {
    const response = await fetch(`${api.baseUrl}/events/12/registrations`, {
      method: 'POST',
    });

    assert.equal(response.status, 401);
  } finally {
    await api.close();
  }
});

test('POST /events/:eventId/registrations returns 403 for an unauthorized role', async () => {
  const api = await startApi(async () => ({ eventId: 12, userId: 34 }));

  try {
    const response = await fetch(`${api.baseUrl}/events/12/registrations`, {
      method: 'POST',
      headers: {
        'x-test-user': '34',
        'x-test-role': 'guest',
      },
    });

    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: 'Forbidden' });
  } finally {
    await api.close();
  }
});

test('GET /events/:eventId/registrations requires authentication', async () => {
  const api = await startApi(async () => ({ eventId: 12, userId: 34 }));

  try {
    const response = await fetch(`${api.baseUrl}/events/12/registrations`);
    assert.equal(response.status, 401);
  } finally {
    await api.close();
  }
});

test('AC-3 organizer roster is returned and member roster is forbidden', async () => {
  const api = await startApi(async () => [
    { id: 34, email: 'member@club.local' },
  ]);

  try {
    const memberResponse = await fetch(`${api.baseUrl}/events/12/registrations`, {
      headers: {
        'x-test-user': '34',
        'x-test-role': 'member',
      },
    });
    assert.equal(memberResponse.status, 403);

    const organizerResponse = await fetch(`${api.baseUrl}/events/12/registrations`, {
      headers: {
        'x-test-user': '7',
        'x-test-role': 'organizer',
      },
    });
    assert.equal(organizerResponse.status, 200);
  } finally {
    await api.close();
  }
});

test('GET /events/:eventId/registrations returns 403 for a member', async () => {
  const api = await startApi(async () => ({ eventId: 12, userId: 34 }));

  try {
    const response = await fetch(`${api.baseUrl}/events/12/registrations`, {
      headers: {
        'x-test-user': '34',
        'x-test-role': 'member',
      },
    });

    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: 'Organizer role required' });
  } finally {
    await api.close();
  }
});
