const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(process.cwd(), 'weave.db');
const db = new Database(dbPath);

const createAuthConfig = (data) => {
  const stmt = db.prepare(`
    INSERT INTO auth_configs (
      composio_auth_config_id, toolkit_slug, toolkit_name, 
      auth_scheme, is_composio_managed
    ) VALUES (?, ?, ?, ?, ?)
  `);
  
  const result = stmt.run(
    data.composio_auth_config_id,
    data.toolkit_slug,
    data.toolkit_name,
    data.auth_scheme,
    data.is_composio_managed !== undefined ? (data.is_composio_managed ? 1 : 0) : 1
  );
  
  return getAuthConfigById(result.lastInsertRowid);
};

const getAuthConfigById = (id) => {
  const stmt = db.prepare('SELECT * FROM auth_configs WHERE id = ?');
  const config = stmt.get(id);
  
  if (!config) {
    throw new Error('Auth config not found');
  }
  
  return config;
};

const getAuthConfigByComposioId = (composioAuthConfigId) => {
  const stmt = db.prepare('SELECT * FROM auth_configs WHERE composio_auth_config_id = ?');
  return stmt.get(composioAuthConfigId);
};

const getAuthConfigByToolkitSlug = (toolkitSlug) => {
  const stmt = db.prepare('SELECT * FROM auth_configs WHERE toolkit_slug = ?');
  return stmt.get(toolkitSlug);
};

const getAllAuthConfigs = () => {
  const stmt = db.prepare('SELECT * FROM auth_configs ORDER BY created_at DESC');
  return stmt.all();
};

const updateAuthConfig = (id, data) => {
  const fields = [];
  const values = [];
  
  if (data.toolkit_name !== undefined) {
    fields.push('toolkit_name = ?');
    values.push(data.toolkit_name);
  }
  
  if (data.auth_scheme !== undefined) {
    fields.push('auth_scheme = ?');
    values.push(data.auth_scheme);
  }
  
  if (data.is_composio_managed !== undefined) {
    fields.push('is_composio_managed = ?');
    values.push(data.is_composio_managed ? 1 : 0);
  }
  
  if (fields.length === 0) {
    return getAuthConfigById(id);
  }
  
  values.push(id);
  const stmt = db.prepare(`UPDATE auth_configs SET ${fields.join(', ')} WHERE id = ?`);
  stmt.run(...values);
  
  return getAuthConfigById(id);
};

const deleteAuthConfig = (id) => {
  const stmt = db.prepare('DELETE FROM auth_configs WHERE id = ?');
  const result = stmt.run(id);
  return result.changes > 0;
};

module.exports = {
  createAuthConfig,
  getAuthConfigById,
  getAuthConfigByComposioId,
  getAuthConfigByToolkitSlug,
  getAllAuthConfigs,
  updateAuthConfig,
  deleteAuthConfig
};