const db = require('./db.cjs');
const { v4: uuidv4 } = require('uuid');

/**
 * Activity Log Service
 * Handles comprehensive logging of all system activities
 */

/**
 * Create a new activity log entry
 * @param {object} logData - Log entry data
 * @returns {object} Created log entry
 */
const createActivityLog = (logData) => {
  const logId = uuidv4();
  
  console.log('🔍 Creating activity log with data:', JSON.stringify(logData, null, 2));
  console.log('🔍 User ID type:', typeof logData.user_id, 'Value:', logData.user_id);
  console.log('🔍 User ID is valid:', typeof logData.user_id === 'number' && !isNaN(logData.user_id));
  
  // Validate user_id before proceeding
  if (typeof logData.user_id !== 'number' || isNaN(logData.user_id)) {
    throw new Error(`Invalid user_id type for activity log: ${logData.user_id} (type: ${typeof logData.user_id})`);
  }
  
  const stmt = db.prepare(`
    INSERT INTO activity_logs (
      id, user_id, log_type, status, toolkit_slug, action_name, display_name,
      duration_ms, connection_id, session_id, input_payload, output_payload,
      error_message, workflow_id, execution_id, step_id, language_sdk,
      version, auth_refresh_required
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  const result = stmt.run(
    logId,
    logData.user_id,
    logData.log_type || 'tool_execution',
    logData.status || 'running',
    logData.toolkit_slug || null,
    logData.action_name || null,
    logData.display_name || null,
    logData.duration_ms || null,
    logData.connection_id || null,
    logData.session_id || null,
    logData.input_payload ? JSON.stringify(logData.input_payload) : null,
    logData.output_payload ? JSON.stringify(logData.output_payload) : null,
    logData.error_message || null,
    logData.workflow_id || null,
    logData.execution_id || null,
    logData.step_id || null,
    logData.language_sdk || 'COMPOSIO-V3-NODE-SDK',
    logData.version || null,
    logData.auth_refresh_required ? 1 : 0
  );
  
  return getActivityLogById(logId);
};

/**
 * Get activity log by ID
 * @param {string} logId - Log entry ID
 * @returns {object|null} Log entry or null
 */
const getActivityLogById = (logId) => {
  const stmt = db.prepare('SELECT * FROM activity_logs WHERE id = ?');
  const log = stmt.get(logId);
  
  if (!log) {
    return null;
  }
  
  // Parse JSON fields
  if (log.input_payload) {
    try {
      log.input_payload = JSON.parse(log.input_payload);
    } catch (e) {
      log.input_payload = null;
    }
  }
  
  if (log.output_payload) {
    try {
      log.output_payload = JSON.parse(log.output_payload);
    } catch (e) {
      log.output_payload = null;
    }
  }
  
  return log;
};

/**
 * Get activity logs by user ID with pagination and filtering
 * @param {number} userId - User ID
 * @param {object} options - Query options
 * @returns {object} Paginated logs
 */
const getActivityLogsByUserId = (userId, options = {}) => {
  const {
    limit = 50,
    offset = 0,
    log_type = null,
    status = null,
    toolkit_slug = null,
    workflow_id = null
  } = options;
  
  // Build WHERE clause
  let whereClause = 'WHERE user_id = ?';
  const params = [userId];
  
  if (log_type) {
    whereClause += ' AND log_type = ?';
    params.push(log_type);
  }
  
  if (status) {
    whereClause += ' AND status = ?';
    params.push(status);
  }
  
  if (toolkit_slug) {
    whereClause += ' AND toolkit_slug = ?';
    params.push(toolkit_slug);
  }
  
  if (workflow_id) {
    whereClause += ' AND workflow_id = ?';
    params.push(workflow_id);
  }
  
  // Get total count
  const countStmt = db.prepare(`SELECT COUNT(*) as total FROM activity_logs ${whereClause}`);
  const countResult = countStmt.get(...params);
  const total = countResult.total;
  
  // Get paginated results
  const dataStmt = db.prepare(`
    SELECT * FROM activity_logs 
    ${whereClause}
    ORDER BY created_at DESC 
    LIMIT ? OFFSET ?
  `);
  
  const logs = dataStmt.all(...params, limit, offset);
  
  // Parse JSON fields for each log
  const parsedLogs = logs.map(log => {
    if (log.input_payload) {
      try {
        log.input_payload = JSON.parse(log.input_payload);
      } catch (e) {
        log.input_payload = null;
      }
    }
    
    if (log.output_payload) {
      try {
        log.output_payload = JSON.parse(log.output_payload);
      } catch (e) {
        log.output_payload = null;
      }
    }
    
    return log;
  });
  
  return {
    logs: parsedLogs,
    total,
    limit,
    offset,
    hasMore: offset + limit < total
  };
};

/**
 * Update activity log status and completion data
 * @param {string} logId - Log entry ID
 * @param {object} updateData - Update data
 * @returns {object|null} Updated log entry
 */
const updateActivityLog = (logId, updateData) => {
  const allowedFields = [
    'status', 'duration_ms', 'output_payload', 'error_message',
    'version', 'auth_refresh_required'
  ];
  
  const updates = [];
  const params = [];
  
  for (const [key, value] of Object.entries(updateData)) {
    if (allowedFields.includes(key)) {
      updates.push(`${key} = ?`);
      
      if (key === 'output_payload' && value) {
        params.push(JSON.stringify(value));
      } else if (key === 'auth_refresh_required') {
        params.push(value ? 1 : 0);
      } else {
        params.push(value);
      }
    }
  }
  
  if (updates.length === 0) {
    return getActivityLogById(logId);
  }
  
  params.push(logId);
  
  const stmt = db.prepare(`
    UPDATE activity_logs 
    SET ${updates.join(', ')} 
    WHERE id = ?
  `);
  
  stmt.run(...params);
  
  return getActivityLogById(logId);
};

/**
 * Get activity logs statistics for a user
 * @param {number} userId - User ID
 * @param {string} timeframe - Timeframe ('day', 'week', 'month')
 * @returns {object} Statistics
 */
const getActivityLogStats = (userId, timeframe = 'day') => {
  let dateFilter = '';
  const params = [userId];
  
  switch (timeframe) {
    case 'day':
      dateFilter = 'AND DATE(created_at) = DATE("now")';
      break;
    case 'week':
      dateFilter = 'AND created_at >= datetime("now", "-7 days")';
      break;
    case 'month':
      dateFilter = 'AND created_at >= datetime("now", "-30 days")';
      break;
  }
  
  // Get status counts
  const statusStmt = db.prepare(`
    SELECT status, COUNT(*) as count 
    FROM activity_logs 
    WHERE user_id = ? ${dateFilter}
    GROUP BY status
  `);
  
  const statusCounts = statusStmt.all(...params);
  
  // Get toolkit counts
  const toolkitStmt = db.prepare(`
    SELECT toolkit_slug, COUNT(*) as count 
    FROM activity_logs 
    WHERE user_id = ? AND toolkit_slug IS NOT NULL ${dateFilter}
    GROUP BY toolkit_slug 
    ORDER BY count DESC 
    LIMIT 10
  `);
  
  const toolkitCounts = toolkitStmt.all(...params);
  
  // Get total count
  const totalStmt = db.prepare(`
    SELECT COUNT(*) as total 
    FROM activity_logs 
    WHERE user_id = ? ${dateFilter}
  `);
  
  const totalResult = totalStmt.get(...params);
  
  return {
    total: totalResult.total,
    statusCounts,
    toolkitCounts,
    timeframe
  };
};

module.exports = {
  createActivityLog,
  getActivityLogById,
  getActivityLogsByUserId,
  updateActivityLog,
  getActivityLogStats
};
