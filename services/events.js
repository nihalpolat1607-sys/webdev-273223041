async function listUpcomingEvents(pool) {
  const result = await pool.query(
    `SELECT e.id, e.title, e.starts_at, e.capacity,
            GREATEST(e.capacity - COUNT(r.user_id), 0)::int AS free_places
     FROM events e
     LEFT JOIN registrations r ON r.event_id = e.id
     WHERE e.starts_at >= NOW()
     GROUP BY e.id, e.title, e.starts_at, e.capacity
     ORDER BY e.starts_at ASC`
  );
  return result.rows;
}

module.exports = { listUpcomingEvents };
