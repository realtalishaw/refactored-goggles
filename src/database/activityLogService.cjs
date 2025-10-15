const { getSupabaseClient } = require('./supabase.cjs');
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
const createActivityLog = async (logData) => {
  const logId = uuidv4();
  
  console.log('🔍 Creating activity log with data:', JSON.stringify(logData, null, 2));
  console.log('🔍 User ID type:', typeof logData.user_id, 'Value:', logData.user_id);
  
  // Validate user_id before proceeding
  if (!logData.user_id) {
    throw new Error(`Invalid user_id for activity log: ${logData.user_id}`);
  }
  
  const supabase = getSupabaseClient();
  
  const { data: log, error } = await supabase
    .from('activity_logs')
    .insert({
      activity_log_id: logId,
      user_id: logData.user_id,
      log_type: logData.log_type || 'tool_execution',
      status: logData.status || 'running',
      toolkit_slug: logData.toolkit_slug || null,
      action_name: logData.action_name || null,
      display_name: logData.display_name || null,
      duration_ms: logData.duration_ms || null,
      connection_id: logData.connection_id || null,
      session_id: logData.session_id || null,
      input_payload: logData.input_payload || null,
      output_payload: logData.output_payload || null,
      error_message: logData.error_message || null,
      workflow_id: logData.workflow_id || null,
      execution_id: logData.execution_id || null,
      step_id: logData.step_id || null,
      language_sdk: logData.language_sdk || 'COMPOSIO-V3-NODE-SDK',
      version: logData.version || null,
      auth_refresh_required: logData.auth_refresh_required || false
    })
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to create activity log: ${error.message}`);
  }
  
  return log;
};

/**
 * Get activity log by ID
 * @param {string} logId - Log entry ID
 * @returns {object|null} Log entry or null
 */
const getActivityLogById = async (logId) => {
  const supabase = getSupabaseClient();
  
  const { data: log, error } = await supabase
    .from('activity_logs')
    .select('*')
    .eq('activity_log_id', logId)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    throw new Error(`Failed to get activity log: ${error.message}`);
  }
  
  return log;
};

/**
 * Get activity logs by user ID with pagination and filtering
 * @param {string} userId - User ID (UUID)
 * @param {object} options - Query options
 * @returns {object} Paginated logs
 */
const getActivityLogsByUserId = async (userId, options = {}) => {
  const {
    limit = 50,
    offset = 0,
    log_type = null,
    status = null,
    toolkit_slug = null,
    workflow_id = null
  } = options;
  
  const supabase = getSupabaseClient();
  
  // Build query
  let query = supabase
    .from('activity_logs')
    .select('*', { count: 'exact' })
    .eq('user_id', userId);
  
  if (log_type) {
    query = query.eq('log_type', log_type);
  }
  
  if (status) {
    query = query.eq('status', status);
  }
  
  if (toolkit_slug) {
    query = query.eq('toolkit_slug', toolkit_slug);
  }
  
  if (workflow_id) {
    query = query.eq('workflow_id', workflow_id);
  }
  
  // Execute query with pagination
  const { data: logs, error, count } = await query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  
  if (error) {
    throw new Error(`Failed to get activity logs: ${error.message}`);
  }
  
  return {
    logs: logs || [],
    total: count || 0,
    limit,
    offset,
    hasMore: offset + limit < (count || 0)
  };
};

/**
 * Update activity log status and completion data
 * @param {string} logId - Log entry ID
 * @param {object} updateData - Update data
 * @returns {object|null} Updated log entry
 */
const updateActivityLog = async (logId, updateData) => {
  const allowedFields = [
    'status', 'duration_ms', 'output_payload', 'error_message',
    'version', 'auth_refresh_required'
  ];
  
  const updateFields = {};
  
  for (const [key, value] of Object.entries(updateData)) {
    if (allowedFields.includes(key)) {
      updateFields[key] = value;
    }
  }
  
  if (Object.keys(updateFields).length === 0) {
    return getActivityLogById(logId);
  }
  
  const supabase = getSupabaseClient();
  
  const { data: log, error } = await supabase
    .from('activity_logs')
    .update(updateFields)
    .eq('activity_log_id', logId)
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to update activity log: ${error.message}`);
  }
  
  return log;
};

/**
 * Get activity logs statistics for a user
 * @param {string} userId - User ID (UUID)
 * @param {string} timeframe - Timeframe ('day', 'week', 'month')
 * @returns {object} Statistics
 */
const getActivityLogStats = async (userId, timeframe = 'day') => {
  let dateFilter = new Date();
  
  switch (timeframe) {
    case 'day':
      dateFilter.setDate(dateFilter.getDate() - 1);
      break;
    case 'week':
      dateFilter.setDate(dateFilter.getDate() - 7);
      break;
    case 'month':
      dateFilter.setDate(dateFilter.getDate() - 30);
      break;
  }
  
  const supabase = getSupabaseClient();
  
  // Get status counts
  const { data: statusData, error: statusError } = await supabase
    .from('activity_logs')
    .select('status')
    .eq('user_id', userId)
    .gte('created_at', dateFilter.toISOString());
  
  if (statusError) {
    throw new Error(`Failed to get status counts: ${statusError.message}`);
  }
  
  // Count statuses manually
  const statusCounts = {};
  statusData.forEach(log => {
    statusCounts[log.status] = (statusCounts[log.status] || 0) + 1;
  });
  
  // Get toolkit counts
  const { data: toolkitData, error: toolkitError } = await supabase
    .from('activity_logs')
    .select('toolkit_slug')
    .eq('user_id', userId)
    .gte('created_at', dateFilter.toISOString())
    .not('toolkit_slug', 'is', null);
  
  if (toolkitError) {
    throw new Error(`Failed to get toolkit counts: ${toolkitError.message}`);
  }
  
  // Count toolkits manually
  const toolkitCounts = {};
  toolkitData.forEach(log => {
    toolkitCounts[log.toolkit_slug] = (toolkitCounts[log.toolkit_slug] || 0) + 1;
  });
  
  // Convert to array and sort
  const toolkitCountsArray = Object.entries(toolkitCounts)
    .map(([toolkit_slug, count]) => ({ toolkit_slug, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
  
  const statusCountsArray = Object.entries(statusCounts)
    .map(([status, count]) => ({ status, count }));
  
  return {
    total: statusData.length,
    statusCounts: statusCountsArray,
    toolkitCounts: toolkitCountsArray,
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
