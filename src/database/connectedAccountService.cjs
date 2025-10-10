const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(process.cwd(), 'weave.db');
const db = new Database(dbPath);

const createConnectedAccount = (data) => {
  const stmt = db.prepare(`
    INSERT INTO connected_accounts (
      user_id, composio_account_id, toolkit_slug, toolkit_name, 
      auth_config_id, status
    ) VALUES (?, ?, ?, ?, ?, ?)
  `);
  
  const result = stmt.run(
    data.user_id,
    data.composio_account_id,
    data.toolkit_slug,
    data.toolkit_name,
    data.auth_config_id,
    data.status || 'active'
  );
  
  return getConnectedAccountById(result.lastInsertRowid);
};

const getConnectedAccountById = (id) => {
  const stmt = db.prepare('SELECT * FROM connected_accounts WHERE id = ?');
  const account = stmt.get(id);
  
  if (!account) {
    throw new Error('Connected account not found');
  }
  
  return account;
};

const getConnectedAccountsByUserId = (userId) => {
  const stmt = db.prepare('SELECT * FROM connected_accounts WHERE user_id = ? ORDER BY created_at DESC');
  return stmt.all(userId);
};

const getConnectedAccountByComposioId = (composioAccountId) => {
  const stmt = db.prepare('SELECT * FROM connected_accounts WHERE composio_account_id = ?');
  return stmt.get(composioAccountId);
};

const getConnectedAccountByUserAndToolkit = (userId, toolkitSlug) => {
  const stmt = db.prepare('SELECT * FROM connected_accounts WHERE user_id = ? AND toolkit_slug = ?');
  return stmt.get(userId, toolkitSlug);
};

const updateConnectedAccountStatus = (id, status) => {
  const stmt = db.prepare('UPDATE connected_accounts SET status = ? WHERE id = ?');
  stmt.run(status, id);
  return getConnectedAccountById(id);
};

const deleteConnectedAccount = (id) => {
  const stmt = db.prepare('DELETE FROM connected_accounts WHERE id = ?');
  const result = stmt.run(id);
  return result.changes > 0;
};

const deleteConnectedAccountByComposioId = (composioAccountId) => {
  const stmt = db.prepare('DELETE FROM connected_accounts WHERE composio_account_id = ?');
  const result = stmt.run(composioAccountId);
  return result.changes > 0;
};

module.exports = {
  createConnectedAccount,
  getConnectedAccountById,
  getConnectedAccountsByUserId,
  getConnectedAccountByComposioId,
  getConnectedAccountByUserAndToolkit,
  updateConnectedAccountStatus,
  deleteConnectedAccount,
  deleteConnectedAccountByComposioId
};