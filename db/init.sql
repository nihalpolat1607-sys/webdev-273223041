CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  starts_at TIMESTAMPTZ NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO users (email, password_hash, role)
VALUES ('member@club.local', '$2b$10$CwTycUXWue0N6NicStXtuO0eQ2W9eO6K8F2Q6N8m8Q2W9eO6K8F2Q', 'member')
ON CONFLICT (email) DO NOTHING;

INSERT INTO events (title, description, starts_at, capacity)
VALUES
  ('Welcome Club Meetup', 'Introductory session for new members.', NOW() + INTERVAL '3 days', 25),
  ('Board Games & Pizza', 'Casual evening games night.', NOW() + INTERVAL '7 days', 15)
ON CONFLICT DO NOTHING;
