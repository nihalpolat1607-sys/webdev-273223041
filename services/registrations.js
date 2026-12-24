function eventFullError() {
  const error = new Error('This event is full');
  error.code = 'EVENT_FULL';
  return error;
}

async function registerForEvent(pool, eventId, userId) {
  const eventResult = await pool.query(
    `SELECT e.id, e.capacity, COUNT(r.user_id)::int AS registered_count
     FROM events e
     LEFT JOIN registrations r ON r.event_id = e.id
     WHERE e.id = $1
     GROUP BY e.id, e.capacity`,
    [eventId]
  );

  const event = eventResult.rows[0];
  if (!event) {
    const error = new Error('Event not found');
    error.code = 'EVENT_NOT_FOUND';
    throw error;
  }

  if (event.registered_count >= event.capacity) {
    throw eventFullError();
  }

  const existing = await pool.query(
    'SELECT 1 FROM registrations WHERE event_id = $1 AND user_id = $2',
    [eventId, userId]
  );
  if (existing.rows.length > 0) {
    const error = new Error('Already registered');
    error.code = 'ALREADY_REGISTERED';
    throw error;
  }

  await pool.query(
    `INSERT INTO registrations (event_id, user_id)
     VALUES ($1, $2)
     ON CONFLICT (event_id, user_id) DO NOTHING`,
    [eventId, userId]
  );

  return { eventId, userId };
}

async function listEventRegistrations(pool, eventId) {
  const result = await pool.query(
    `SELECT u.id, u.email
     FROM registrations r
     JOIN users u ON u.id = r.user_id
     WHERE r.event_id = $1
     ORDER BY u.email ASC`,
    [eventId]
  );
  return result.rows;
}

async function cancelRegistration(pool, eventId, userId) {
  const result = await pool.query(
    'DELETE FROM registrations WHERE event_id = $1 AND user_id = $2',
    [eventId, userId]
  );
  return { eventId, userId, cancelled: result.rowCount > 0 };
}

async function listMyRegistrations(pool, userId) {
  const result = await pool.query(
    `SELECT e.id, e.title, e.starts_at, e.capacity
     FROM registrations r
     JOIN events e ON e.id = r.event_id
     WHERE r.user_id = $1
     ORDER BY e.starts_at ASC`,
    [userId]
  );
  return result.rows;
}

module.exports = {
  registerForEvent,
  listEventRegistrations,
  cancelRegistration,
  listMyRegistrations,
};
