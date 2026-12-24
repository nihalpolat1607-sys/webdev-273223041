const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const app = require('../server');
const pool = require('../db/pool');

async function startApi() {
  const server = await new Promise((resolve, reject) => {
    const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
    listening.once('error', reject);
  });
  const address = server.address();

  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

function restoreEnv(name, value) {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}

test('startup exits and names missing required environment variables', () => {
  const serverPath = path.join(__dirname, '..', 'server.js');
  const result = spawnSync(process.execPath, [serverPath], {
    encoding: 'utf8',
    env: {
      PATH: process.env.PATH,
      DATABASE_URL: '',
      SESSION_SECRET: '',
    },
  });

  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    /Missing required environment variables: DATABASE_URL, SESSION_SECRET/
  );
});

test('GET /health is healthy without a configured database', async () => {
  const databaseUrl = process.env.DATABASE_URL;
  const query = pool.query;
  delete process.env.DATABASE_URL;
  pool.query = async () => {
    throw new Error('query should not run without DATABASE_URL');
  };
  const api = await startApi();

  try {
    const response = await fetch(`${api.baseUrl}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
  } finally {
    await api.close();
    pool.query = query;
    restoreEnv('DATABASE_URL', databaseUrl);
  }
});

test('GET /health checks PostgreSQL and reports failures without details', async () => {
  const databaseUrl = process.env.DATABASE_URL;
  const query = pool.query;
  process.env.DATABASE_URL = 'postgres://placeholder';
  pool.query = async (sql) => {
    assert.equal(sql, 'SELECT 1');
    return { rows: [{ '?column?': 1 }] };
  };
  const api = await startApi();

  try {
    const healthy = await fetch(`${api.baseUrl}/health`);
    assert.equal(healthy.status, 200);
    assert.deepEqual(await healthy.json(), { status: 'ok' });

    pool.query = async () => {
      throw new Error('password=private connection details');
    };
    const unhealthy = await fetch(`${api.baseUrl}/health`);
    const body = await unhealthy.json();
    assert.equal(unhealthy.status, 503);
    assert.deepEqual(body, { status: 'unhealthy' });
    assert.doesNotMatch(JSON.stringify(body), /private|password|connection details/i);
  } finally {
    await api.close();
    pool.query = query;
    restoreEnv('DATABASE_URL', databaseUrl);
  }
});

test('production error handler returns clean JSON for 404 and unexpected errors', async () => {
  const nodeEnv = process.env.NODE_ENV;
  const query = pool.query;
  const logError = console.error;
  process.env.NODE_ENV = 'production';
  pool.query = async () => {
    throw new Error('password=private connection details');
  };
  console.error = () => {};
  const api = await startApi();

  try {
    const missing = await fetch(`${api.baseUrl}/not-found`);
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), { error: 'Not Found' });

    const failedRequest = await fetch(`${api.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'member@example.test', password: 'test-password' }),
    });
    const body = await failedRequest.json();
    assert.equal(failedRequest.status, 500);
    assert.deepEqual(body, { error: 'Internal Server Error' });
    assert.doesNotMatch(JSON.stringify(body), /private|password|connection details|stack/i);
  } finally {
    await api.close();
    pool.query = query;
    console.error = logError;
    restoreEnv('NODE_ENV', nodeEnv);
  }
});
