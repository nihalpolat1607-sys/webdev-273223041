async function linkVerifiedGoogleAccount(pool, googleAccount) {
  if (!googleAccount || googleAccount.verified !== true) {
    const error = new Error('Google email is not verified');
    error.code = 'UNVERIFIED_GOOGLE_ACCOUNT';
    throw error;
  }

  const existing = await pool.query(
    'SELECT id, email, role FROM users WHERE email = $1 LIMIT 1',
    [googleAccount.email.toLowerCase()]
  );
  if (existing.rows[0]) {
    return existing.rows[0];
  }

  const created = await pool.query(
    `INSERT INTO users (email, password_hash, role)
     VALUES ($1, '', 'member')
     ON CONFLICT (email) DO UPDATE SET email = users.email
     RETURNING id, email, role`,
    [googleAccount.email.toLowerCase()]
  );
  return created.rows[0];
}

module.exports = { linkVerifiedGoogleAccount };
