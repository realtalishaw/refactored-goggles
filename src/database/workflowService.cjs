const { getSupabaseClient } = require('./supabase.cjs');

// Create a workflow
const createWorkflow = async (data) => {
  const supabase = getSupabaseClient();
  
  const { data: workflow, error } = await supabase
    .from('workflows')
    .insert({
      workflow_id: data.suggestion_id, // Use suggestion_id as the workflow_id
      user_id: data.user_id,
      title: data.title,
      description: data.description,
      workflow_json: data.workflow_json,
      user_inputs: data.user_inputs || {},
      auth_mapping: data.auth_mapping,
      trigger_id: data.trigger_id || null,
      status: data.status || 'testing'
    })
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to create workflow: ${error.message}`);
  }
  
  return workflow;
};

// Get workflow by ID (using workflow_id, not UUID)
const getWorkflowById = async (id) => {
  const supabase = getSupabaseClient();
  
  const { data: workflow, error } = await supabase
    .from('workflows')
    .select('*')
    .eq('workflow_id', id)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    throw new Error(`Failed to get workflow: ${error.message}`);
  }
  
  // Add 'id' alias for backward compatibility
  if (workflow) {
    workflow.id = workflow.workflow_id;
  }
  
  return workflow;
};

// Get workflows by user ID
const getWorkflowsByUserId = async (userId) => {
  const supabase = getSupabaseClient();
  
  const { data: workflows, error } = await supabase
    .from('workflows')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  
  if (error) {
    throw new Error(`Failed to get workflows: ${error.message}`);
  }
  
  // Add 'id' alias for backward compatibility
  return (workflows || []).map(w => ({ ...w, id: w.workflow_id }));
};

// Update workflow status
const updateWorkflowStatus = async (id, status) => {
  const supabase = getSupabaseClient();
  
  const { data: workflow, error } = await supabase
    .from('workflows')
    .update({ status })
    .eq('workflow_id', id)
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to update workflow status: ${error.message}`);
  }
  
  if (workflow) {
    workflow.id = workflow.workflow_id;
  }
  
  return workflow;
};

// Update workflow trigger ID
const updateWorkflowTriggerId = async (id, triggerId) => {
  const supabase = getSupabaseClient();
  
  const { data: workflow, error } = await supabase
    .from('workflows')
    .update({ trigger_id: triggerId })
    .eq('workflow_id', id)
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to update workflow trigger ID: ${error.message}`);
  }
  
  if (workflow) {
    workflow.id = workflow.workflow_id;
  }
  
  return workflow;
};

// Update workflow data and user inputs
const updateWorkflowData = async (id, data) => {
  const updateFields = {};
  
  if (data.workflow_json !== undefined) {
    updateFields.workflow_json = data.workflow_json;
  }
  
  if (data.user_inputs !== undefined) {
    updateFields.user_inputs = data.user_inputs;
  }
  
  if (data.title !== undefined) {
    updateFields.title = data.title;
  }
  
  if (data.description !== undefined) {
    updateFields.description = data.description;
  }
  
  if (Object.keys(updateFields).length === 0) {
    return getWorkflowById(id);
  }
  
  const supabase = getSupabaseClient();
  
  const { data: workflow, error } = await supabase
    .from('workflows')
    .update(updateFields)
    .eq('workflow_id', id)
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to update workflow data: ${error.message}`);
  }
  
  if (workflow) {
    workflow.id = workflow.workflow_id;
  }
  
  return workflow;
};

// Update workflow user inputs only
const updateWorkflowInputs = async (id, userInputs) => {
  const supabase = getSupabaseClient();
  
  const { data: workflow, error } = await supabase
    .from('workflows')
    .update({ user_inputs: userInputs })
    .eq('workflow_id', id)
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to update workflow inputs: ${error.message}`);
  }
  
  if (workflow) {
    workflow.id = workflow.workflow_id;
  }
  
  return workflow;
};

// Delete workflow
const deleteWorkflow = async (id) => {
  const supabase = getSupabaseClient();
  
  // Delete workflow (executions and steps will cascade)
  const { error } = await supabase
    .from('workflows')
    .delete()
    .eq('workflow_id', id);
  
  if (error) {
    throw new Error(`Failed to delete workflow: ${error.message}`);
  }
  
  return true;
};

// Create execution
const createExecution = async (data) => {
  const supabase = getSupabaseClient();
  
  const { data: execution, error } = await supabase
    .from('workflow_executions')
    .insert({
      workflow_id: data.workflow_id,
      status: data.status || 'running',
      trigger_data: data.trigger_data || null
    })
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to create execution: ${error.message}`);
  }
  
  return execution;
};

// Get execution by ID
const getExecutionById = async (id) => {
  const supabase = getSupabaseClient();
  
  const { data: execution, error } = await supabase
    .from('workflow_executions')
    .select('*')
    .eq('id', id)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    throw new Error(`Failed to get execution: ${error.message}`);
  }
  
  return execution;
};

// Get executions by workflow ID
const getExecutionsByWorkflowId = async (workflowId, limit = 10) => {
  const supabase = getSupabaseClient();
  
  const { data: executions, error } = await supabase
    .from('workflow_executions')
    .select('*')
    .eq('workflow_id', workflowId)
    .order('started_at', { ascending: false })
    .limit(limit);
  
  if (error) {
    throw new Error(`Failed to get executions: ${error.message}`);
  }
  
  return executions || [];
};

// Update execution status
const updateExecutionStatus = async (id, status, errorMessage = null) => {
  const supabase = getSupabaseClient();
  
  const updateFields = { status };
  
  if (errorMessage) {
    updateFields.error_message = errorMessage;
  }
  
  if (['completed', 'failed', 'cancelled'].includes(status)) {
    updateFields.completed_at = new Date().toISOString();
  }
  
  const { data: execution, error } = await supabase
    .from('workflow_executions')
    .update(updateFields)
    .eq('id', id)
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to update execution status: ${error.message}`);
  }
  
  return execution;
};

// Create execution step
const createExecutionStep = async (data) => {
  const supabase = getSupabaseClient();
  
  const { data: step, error } = await supabase
    .from('workflow_execution_steps')
    .insert({
      execution_id: data.execution_id,
      step_index: data.step_index,
      step_name: data.step_name,
      app_name: data.app_name,
      action_name: data.action_name,
      status: data.status || 'pending',
      input_data: data.input_data || null,
      output_data: data.output_data || null,
      error_message: data.error_message || null
    })
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to create execution step: ${error.message}`);
  }
  
  return step;
};

// Get execution step by ID
const getExecutionStepById = async (id) => {
  const supabase = getSupabaseClient();
  
  const { data: step, error } = await supabase
    .from('workflow_execution_steps')
    .select('*')
    .eq('id', id)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    throw new Error(`Failed to get execution step: ${error.message}`);
  }
  
  return step;
};

// Get execution steps by execution ID
const getExecutionStepsByExecutionId = async (executionId) => {
  const supabase = getSupabaseClient();
  
  const { data: steps, error } = await supabase
    .from('workflow_execution_steps')
    .select('*')
    .eq('execution_id', executionId)
    .order('step_index', { ascending: true });
  
  if (error) {
    throw new Error(`Failed to get execution steps: ${error.message}`);
  }
  
  return steps || [];
};

// Update execution step status
const updateExecutionStepStatus = async (id, status, outputData = null, errorMessage = null) => {
  const supabase = getSupabaseClient();
  
  const updateFields = { status };
  const now = new Date().toISOString();
  
  if (status === 'running') {
    updateFields.started_at = now;
  } else if (['completed', 'failed', 'skipped'].includes(status)) {
    updateFields.completed_at = now;
    if (outputData !== null) {
      updateFields.output_data = outputData;
    }
    if (errorMessage) {
      updateFields.error_message = errorMessage;
    }
  }
  
  const { data: step, error } = await supabase
    .from('workflow_execution_steps')
    .update(updateFields)
    .eq('id', id)
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to update execution step status: ${error.message}`);
  }
  
  return step;
};

// Get workflow with latest execution
const getWorkflowWithLatestExecution = async (workflowId) => {
  const workflow = await getWorkflowById(workflowId);
  if (!workflow) return null;
  
  const executions = await getExecutionsByWorkflowId(workflowId, 1);
  workflow.latest_execution = executions[0] || null;
  
  return workflow;
};

// Get all workflows with latest execution for a user
const getWorkflowsWithLatestExecutions = async (userId) => {
  const workflows = await getWorkflowsByUserId(userId);
  
  const workflowsWithExecutions = await Promise.all(
    workflows.map(async (workflow) => {
      const executions = await getExecutionsByWorkflowId(workflow.workflow_id, 1);
      workflow.latest_execution = executions[0] || null;
      return workflow;
    })
  );
  
  return workflowsWithExecutions;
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
