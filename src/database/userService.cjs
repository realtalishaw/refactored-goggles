const db = require('./db.cjs');

// Create a new user
const createUser = (userData) => {
  const stmt = db.prepare(`
    INSERT INTO users (clerk_user_id, email, first_name, last_name)
    VALUES (?, ?, ?, ?)
  `);
  
  const result = stmt.run(
    userData.clerk_user_id,
    userData.email || null,
    userData.first_name || null,
    userData.last_name || null
  );
  
  return getUserById(result.lastInsertRowid);
};

// Get user by ID
const getUserById = (id) => {
  const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
  return stmt.get(id);
};

// Get user by Clerk user ID
const getUserByClerkId = (clerk_user_id) => {
  const stmt = db.prepare('SELECT * FROM users WHERE clerk_user_id = ?');
  return stmt.get(clerk_user_id);
};

// Update user
const updateUser = (id, userData) => {
  const fields = [];
  const values = [];
  
  if (userData.email !== undefined) {
    fields.push('email = ?');
    values.push(userData.email);
  }
  if (userData.first_name !== undefined) {
    fields.push('first_name = ?');
    values.push(userData.first_name);
  }
  if (userData.last_name !== undefined) {
    fields.push('last_name = ?');
    values.push(userData.last_name);
  }
  
  if (fields.length === 0) {
    return getUserById(id);
  }
  
  values.push(id);
  const stmt = db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`);
  stmt.run(...values);
  
  return getUserById(id);
};

// Delete user
const deleteUser = (id) => {
  const stmt = db.prepare('DELETE FROM users WHERE id = ?');
  const result = stmt.run(id);
  return result.changes > 0;
};

// Get all users (for admin purposes)
const getAllUsers = () => {
  const stmt = db.prepare('SELECT * FROM users ORDER BY created_at DESC');
  return stmt.all();
};

// Check if user exists by Clerk user ID
const userExists = (clerk_user_id) => {
  const stmt = db.prepare('SELECT 1 FROM users WHERE clerk_user_id = ?');
  return stmt.get(clerk_user_id) !== undefined;
};

module.exports = {
  createUser,
  getUserById,
  getUserByClerkId,
  updateUser,
  deleteUser,
  getAllUsers,
  userExists
};
