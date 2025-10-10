const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(process.cwd(), 'weave.db');
const db = new Database(dbPath);

// Create a workflow
const createWorkflow = (data) => {
  const stmt = db.prepare(`
    INSERT INTO workflows (
      id, user_id, title, description, 
      workflow_json, user_inputs, auth_mapping, trigger_id, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  const result = stmt.run(
    data.suggestion_id, // Use suggestion_id as the primary key
    data.user_id,
    data.title,
    data.description,
    JSON.stringify(data.workflow_json),
    JSON.stringify(data.user_inputs || {}),
    JSON.stringify(data.auth_mapping),
    data.trigger_id || null,
    data.status || 'testing'
  );
  
  return getWorkflowById(data.suggestion_id);
};

// Get workflow by ID
const getWorkflowById = (id) => {
  const stmt = db.prepare('SELECT * FROM workflows WHERE id = ?');
  const workflow = stmt.get(id);
  
  if (!workflow) {
    return null;
  }
  
  // Parse JSON fields
  workflow.workflow_json = JSON.parse(workflow.workflow_json);
  workflow.user_inputs = workflow.user_inputs ? JSON.parse(workflow.user_inputs) : {};
  workflow.auth_mapping = JSON.parse(workflow.auth_mapping);
  
  return workflow;
};

// Get workflows by user ID
const getWorkflowsByUserId = (userId) => {
  const stmt = db.prepare('SELECT * FROM workflows WHERE user_id = ? ORDER BY created_at DESC');
  const workflows = stmt.all(userId);
  
  // Parse JSON fields
  return workflows.map(w => ({
    ...w,
    workflow_json: JSON.parse(w.workflow_json),
    user_inputs: w.user_inputs ? JSON.parse(w.user_inputs) : {},
    auth_mapping: JSON.parse(w.auth_mapping)
  }));
};

// Update workflow status
const updateWorkflowStatus = (id, status) => {
  const stmt = db.prepare('UPDATE workflows SET status = ? WHERE id = ?');
  stmt.run(status, id);
  return getWorkflowById(id);
};

// Update workflow trigger ID
const updateWorkflowTriggerId = (id, triggerId) => {
  const stmt = db.prepare('UPDATE workflows SET trigger_id = ? WHERE id = ?');
  stmt.run(triggerId, id);
  return getWorkflowById(id);
};

// Update workflow data and user inputs
const updateWorkflowData = (id, data) => {
  const updates = [];
  const values = [];
  
  if (data.workflow_json !== undefined) {
    updates.push('workflow_json = ?');
    values.push(JSON.stringify(data.workflow_json));
  }
  
  if (data.user_inputs !== undefined) {
    updates.push('user_inputs = ?');
    values.push(JSON.stringify(data.user_inputs));
  }
  
  if (data.title !== undefined) {
    updates.push('title = ?');
    values.push(data.title);
  }
  
  if (data.description !== undefined) {
    updates.push('description = ?');
    values.push(data.description);
  }
  
  if (updates.length === 0) {
    return getWorkflowById(id);
  }
  
  values.push(id);
  const stmt = db.prepare(`UPDATE workflows SET ${updates.join(', ')} WHERE id = ?`);
  stmt.run(...values);
  
  return getWorkflowById(id);
};

// Update workflow user inputs only
const updateWorkflowInputs = (id, userInputs) => {
  const stmt = db.prepare('UPDATE workflows SET user_inputs = ? WHERE id = ?');
  stmt.run(JSON.stringify(userInputs), id);
  return getWorkflowById(id);
};

// Delete workflow
const deleteWorkflow = (id) => {
  const stmt = db.prepare('DELETE FROM workflows WHERE id = ?');
  stmt.run(id);
};

// Create execution
const createExecution = (data) => {
  const stmt = db.prepare(`
    INSERT INTO workflow_executions (
      workflow_id, status, trigger_data
    ) VALUES (?, ?, ?)
  `);
  
  const result = stmt.run(
    data.workflow_id,
    data.status || 'running',
    data.trigger_data ? JSON.stringify(data.trigger_data) : null
  );
  
  return getExecutionById(result.lastInsertRowid);
};

// Get execution by ID
const getExecutionById = (id) => {
  const stmt = db.prepare('SELECT * FROM workflow_executions WHERE id = ?');
  const execution = stmt.get(id);
  
  if (!execution) {
    return null;
  }
  
  if (execution.trigger_data) {
    execution.trigger_data = JSON.parse(execution.trigger_data);
  }
  
  return execution;
};

// Get executions by workflow ID
const getExecutionsByWorkflowId = (workflowId, limit = 10) => {
  const stmt = db.prepare(`
    SELECT * FROM workflow_executions 
    WHERE workflow_id = ? 
    ORDER BY started_at DESC 
    LIMIT ?
  `);
  const executions = stmt.all(workflowId, limit);
  
  return executions.map(e => ({
    ...e,
    trigger_data: e.trigger_data ? JSON.parse(e.trigger_data) : null
  }));
};

// Update execution status
const updateExecutionStatus = (id, status, errorMessage = null) => {
  const stmt = db.prepare(`
    UPDATE workflow_executions 
    SET status = ?, error_message = ?, completed_at = ? 
    WHERE id = ?
  `);
  
  const completedAt = ['completed', 'failed', 'cancelled'].includes(status) 
    ? new Date().toISOString() 
    : null;
  
  stmt.run(status, errorMessage, completedAt, id);
  return getExecutionById(id);
};

// Create execution step
const createExecutionStep = (data) => {
  const stmt = db.prepare(`
    INSERT INTO workflow_execution_steps (
      execution_id, step_index, step_name, app_name, action_name,
      status, input_data, output_data, error_message
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  const result = stmt.run(
    data.execution_id,
    data.step_index,
    data.step_name,
    data.app_name,
    data.action_name,
    data.status || 'pending',
    data.input_data ? JSON.stringify(data.input_data) : null,
    data.output_data ? JSON.stringify(data.output_data) : null,
    data.error_message || null
  );
  
  return getExecutionStepById(result.lastInsertRowid);
};

// Get execution step by ID
const getExecutionStepById = (id) => {
  const stmt = db.prepare('SELECT * FROM workflow_execution_steps WHERE id = ?');
  const step = stmt.get(id);
  
  if (!step) {
    return null;
  }
  
  if (step.input_data) step.input_data = JSON.parse(step.input_data);
  if (step.output_data) step.output_data = JSON.parse(step.output_data);
  
  return step;
};

// Get execution steps by execution ID
const getExecutionStepsByExecutionId = (executionId) => {
  const stmt = db.prepare(`
    SELECT * FROM workflow_execution_steps 
    WHERE execution_id = ? 
    ORDER BY step_index ASC
  `);
  const steps = stmt.all(executionId);
  
  return steps.map(s => ({
    ...s,
    input_data: s.input_data ? JSON.parse(s.input_data) : null,
    output_data: s.output_data ? JSON.parse(s.output_data) : null
  }));
};

// Update execution step status
const updateExecutionStepStatus = (id, status, outputData = null, errorMessage = null) => {
  const now = new Date().toISOString();
  
  let stmt;
  if (status === 'running') {
    stmt = db.prepare(`
      UPDATE workflow_execution_steps 
      SET status = ?, started_at = ? 
      WHERE id = ?
    `);
    stmt.run(status, now, id);
  } else if (['completed', 'failed', 'skipped'].includes(status)) {
    stmt = db.prepare(`
      UPDATE workflow_execution_steps 
      SET status = ?, output_data = ?, error_message = ?, completed_at = ? 
      WHERE id = ?
    `);
    stmt.run(
      status, 
      outputData ? JSON.stringify(outputData) : null,
      errorMessage,
      now,
      id
    );
  }
  
  return getExecutionStepById(id);
};

// Get workflow with latest execution
const getWorkflowWithLatestExecution = (workflowId) => {
  const workflow = getWorkflowById(workflowId);
  if (!workflow) return null;
  
  const executions = getExecutionsByWorkflowId(workflowId, 1);
  workflow.latest_execution = executions[0] || null;
  
  return workflow;
};

// Get all workflows with latest execution for a user
const getWorkflowsWithLatestExecutions = (userId) => {
  const workflows = getWorkflowsByUserId(userId);
  
  return workflows.map(workflow => {
    const executions = getExecutionsByWorkflowId(workflow.id, 1);
    workflow.latest_execution = executions[0] || null;
    return workflow;
  });
};

module.exports = {
  createWorkflow,
  getWorkflowById,
  getWorkflowsByUserId,
  updateWorkflowStatus,
  updateWorkflowTriggerId,
  updateWorkflowData,
  updateWorkflowInputs,
  deleteWorkflow,
  createExecution,
  getExecutionById,
  getExecutionsByWorkflowId,
  updateExecutionStatus,
  createExecutionStep,
  getExecutionStepById,
  getExecutionStepsByExecutionId,
  updateExecutionStepStatus,
  getWorkflowWithLatestExecution,
  getWorkflowsWithLatestExecutions
};
