require('dotenv').config();
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcrypt');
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

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.post('/auth/login', async (req, res) => {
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
  } catch (err) {
    return res.status(500).json({ error: 'Database error' });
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

app.get('/events', requireAuth, async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, title, description, starts_at, capacity
       FROM events
       WHERE starts_at >= NOW()
       ORDER BY starts_at ASC`
    );
    return res.json({ events: result.rows });
  } catch (err) {
    return res.status(500).json({ error: 'Database error' });
  }
});

app.use('/events', createRegistrationsRouter({ pool }));

app.get('/registrations', requireAuth, (_req, res) => {
  res.sendFile(`${__dirname}/public/registrations.html`);
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

module.exports = app;
