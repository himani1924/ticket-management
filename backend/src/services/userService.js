const { query } = require('../db');

function mapUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
  };
}

async function listUsers() {
  const result = await query('SELECT id, name, email FROM users ORDER BY name ASC');
  return result.rows.map(mapUser);
}

async function getUserById(id) {
  const result = await query('SELECT id, name, email FROM users WHERE id = $1', [id]);
  return mapUser(result.rows[0]);
}

async function userExists(id) {
  const result = await query('SELECT 1 FROM users WHERE id = $1', [id]);
  return result.rows.length > 0;
}

module.exports = {
  listUsers,
  getUserById,
  userExists,
};
