require('dotenv').config();

const REQUIRED_ENV_VARS = ['DATABASE_URL', 'SESSION_SECRET'];

function validateEnvironment() {
  const missing = REQUIRED_ENV_VARS.filter(
    (name) => !process.env[name] || !process.env[name].trim()
  );

  if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }
}

if (require.main === module) {
  validateEnvironment();
}

const express = require('express');
const session = require('express-session');
const bcrypt = require('bcrypt');
const { STATUS_CODES } = require('node:http');
const pool = require('./db/pool');
const { createRegistrationsRouter } = require('./routes/registrations');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use('/public', express.static('public'));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'change-me',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax' },
  })
);

function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  return next();
}

app.get('/health', async (_req, res) => {
  if (!process.env.DATABASE_URL) {
    return res.json({ status: 'ok' });
  }

  try {
    await pool.query('SELECT 1');
    return res.json({ status: 'ok' });
  } catch (_error) {
    console.error('Health check database query failed');
    return res.status(503).json({ status: 'unhealthy' });
  }
});

app.post('/auth/login', async (req, res, next) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const result = await pool.query(
      'SELECT id, email, password_hash, role FROM users WHERE LOWER(email) = $1 LIMIT 1',
      [email]
    );
    const user = result.rows[0];
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    req.session.user = { id: user.id, email: user.email, role: user.role };
    return res.json({ user: req.session.user });
  } catch (error) {
    return next(error);
  }
});

app.post('/auth/logout', (req, res) => {
  if (!req.session) {
    return res.json({ ok: true });
  }
  return req.session.destroy(() => {
    res.json({ ok: true });
  });
});

app.get('/events', requireAuth, async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, title, description, starts_at, capacity
       FROM events
       WHERE starts_at >= NOW()
       ORDER BY starts_at ASC`
    );
    return res.json({ events: result.rows });
  } catch (error) {
    return next(error);
  }
});

app.use('/events', createRegistrationsRouter({ pool }));

app.get('/registrations', requireAuth, (_req, res) => {
  res.sendFile(`${__dirname}/public/registrations.html`);
});

app.use((req, _res, next) => {
  const error = new Error(`Cannot ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
});

app.use((error, _req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  const status =
    Number.isInteger(error.status) && error.status >= 400 && error.status < 600
      ? error.status
      : 500;
  const response = { error: STATUS_CODES[status] || 'Internal Server Error' };

  console.error(error);

  if (process.env.NODE_ENV !== 'production') {
    response.message = error.message;
    response.stack = error.stack;
  }

  return res.status(status).json(response);
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

module.exports = app;
