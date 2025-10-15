const express = require('express');
const router = express.Router();

const { getUserByClerkId } = require('../../src/database/userService.cjs');
const { getConnectedAccountByUserAndToolkit } = require('../../src/database/connectedAccountService.cjs');
const {
  createWorkflow,
  getWorkflowById,
  getWorkflowsByUserId,
  updateWorkflowStatus,
  updateWorkflowTriggerId,
  updateWorkflowData,
  updateWorkflowInputs,
  deleteWorkflow,
  getExecutionById,
  getExecutionsByWorkflowId,
  getExecutionStepsByExecutionId,
  getWorkflowsWithLatestExecutions,
  getWorkflowWithLatestExecution
} = require('../../src/database/workflowService.cjs');

const { triggerManager } = require('../services/triggerManager.cjs');
const { workflowExecutor } = require('../services/workflowExecutor.cjs');
const { ngrokService } = require('../services/ngrokService.cjs');

/**
 * POST /api/workflows
 * Create a new workflow
 */
router.post('/api/workflows', async (req, res) => {
  try {
    const { clerk_user_id, workflow_data, title, description, suggestion_id, user_inputs } = req.body;
    
    console.log('=== CREATE WORKFLOW REQUEST ===');
    console.log('Clerk User ID:', clerk_user_id);
    console.log('Title:', title);
    console.log('Workflow Data Structure:', JSON.stringify(workflow_data, null, 2));
    
    if (!clerk_user_id || !workflow_data) {
      return res.status(400).json({ error: 'clerk_user_id and workflow_data are required' });
    }
    
    // Get user from database
    const user = await getUserByClerkId(clerk_user_id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // For workflow creation, we just save the data without parsing nodes
    // Node parsing and validation happens during execution
    console.log('Creating workflow without parsing nodes - will parse during execution');
    
    // Create workflow in database with empty auth mapping initially
    const workflow = await createWorkflow({
      user_id: user.id,
      suggestion_id: suggestion_id, // This will be used as the primary key (UUID)
      title: title || 'Untitled Workflow',
      description: description || '',
      workflow_json: workflow_data,
      user_inputs: user_inputs || {}, // User-provided values for {{inputs.x}} placeholders
      auth_mapping: JSON.stringify({}), // Empty initially, will be built during execution
      status: 'testing'
    });
    
    if (!workflow) {
      return res.status(500).json({ error: 'Failed to create workflow in database' });
    }
    
    console.log('Workflow created in database with ID:', workflow.id);
    
    console.log('=== WORKFLOW CREATED SUCCESSFULLY ===');
    
    res.json({
      success: true,
      workflow: {
        id: workflow.id,
        title: workflow.title,
        description: workflow.description,
        status: workflow.status
      }
    });
    
  } catch (error) {
    console.error('Error creating workflow:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/workflows
 * List all workflows for a user
 */
router.get('/api/workflows', async (req, res) => {
  try {
    const { clerk_user_id } = req.query;
    
    if (!clerk_user_id) {
      return res.status(400).json({ error: 'clerk_user_id is required' });
    }
    
    const user = await getUserByClerkId(clerk_user_id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const workflows = await getWorkflowsWithLatestExecutions(user.id);
    
    res.json({
      success: true,
      workflows: workflows
    });
    
  } catch (error) {
    console.error('Error fetching workflows:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/workflows/:id
 * Get workflow details with latest execution
 */
router.get('/api/workflows/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const workflow = await getWorkflowWithLatestExecution(id);
    
    if (!workflow) {
      return res.status(404).json({ error: 'Workflow not found' });
    }
    
    res.json({
      success: true,
      workflow: workflow
    });
    
  } catch (error) {
    console.error('Error fetching workflow:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/workflows/:id/inputs
 * Update workflow user inputs
 */
router.put('/api/workflows/:id/inputs', async (req, res) => {
  try {
    const { id } = req.params;
    const { user_inputs } = req.body;
    
    console.log('=== UPDATE WORKFLOW INPUTS ===');
    console.log('Workflow ID:', id);
    console.log('User Inputs:', user_inputs);
    
    if (!user_inputs) {
      return res.status(400).json({ error: 'user_inputs is required' });
    }
    
    const workflow = await getWorkflowById(id);
    if (!workflow) {
      return res.status(404).json({ error: 'Workflow not found' });
    }
    
    // Update workflow inputs
    const updatedWorkflow = await updateWorkflowInputs(id, user_inputs);
    
    if (!updatedWorkflow) {
      return res.status(500).json({ error: 'Failed to update workflow inputs' });
    }
    
    console.log('Workflow inputs updated successfully');
    
    res.json({
      success: true,
      workflow: updatedWorkflow
    });
    
  } catch (error) {
    console.error('Error updating workflow inputs:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/workflows/:id/execute
 * Manually trigger workflow execution
 */
router.post('/api/workflows/:id/execute', async (req, res) => {
  try {
    const { id } = req.params;
    const { clerk_user_id, trigger_data } = req.body;
    
    console.log('=== MANUAL WORKFLOW EXECUTION ===');
    console.log('Workflow ID:', id);
    console.log('User ID:', clerk_user_id);
    
    if (!clerk_user_id) {
      return res.status(400).json({ error: 'clerk_user_id is required' });
    }
    
    const workflow = await getWorkflowById(id);
    if (!workflow) {
      return res.status(404).json({ error: 'Workflow not found' });
    }
    
    // Start execution and get execution ID
    workflowExecutor.execute(workflow, clerk_user_id, trigger_data)
      .then(result => {
        console.log('Workflow execution completed:', result);
      })
      .catch(error => {
        console.error('Workflow execution error:', error);
      });
    
    // Get the latest execution for this workflow to return the ID
    const executions = await getExecutionsByWorkflowId(workflow.id);
    const latestExecution = executions && executions.length > 0 ? executions[executions.length - 1] : null;
    
    if (!latestExecution) {
      return res.status(500).json({ error: 'Failed to create execution record' });
    }
    
    // Return immediately with execution started
    res.json({
      success: true,
      message: 'Workflow execution started',
      execution_id: latestExecution.id,
      workflow_id: workflow.id
    });
    
  } catch (error) {
    console.error('Error starting workflow execution:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/workflows/:id/executions
 * Get execution history for a workflow
 */
router.get('/api/workflows/:id/executions', async (req, res) => {
  try {
    const { id } = req.params;
    const { limit } = req.query;
    
    const executions = await getExecutionsByWorkflowId(
      id, 
      limit ? parseInt(limit) : 10
    );
    
    res.json({
      success: true,
      executions: executions
    });
    
  } catch (error) {
    console.error('Error fetching executions:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/executions/:id
 * Get execution details with all steps
 */
router.get('/api/executions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const execution = await getExecutionById(parseInt(id));
    if (!execution) {
      return res.status(404).json({ error: 'Execution not found' });
    }
    
    const steps = await getExecutionStepsByExecutionId(parseInt(id));
    
    res.json({
      success: true,
      execution: {
        ...execution,
        steps: steps
      }
    });
    
  } catch (error) {
    console.error('Error fetching execution:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/webhooks/trigger/:workflowId
 * Receive trigger events from Composio
 */
router.post('/api/webhooks/trigger/:workflowId', async (req, res) => {
  try {
    const { workflowId } = req.params;
    const triggerData = req.body;
    
    console.log('=== TRIGGER WEBHOOK RECEIVED ===');
    console.log('Workflow ID:', workflowId);
    console.log('Trigger Data:', JSON.stringify(triggerData, null, 2));
    
    const workflow = await getWorkflowById(parseInt(workflowId));
    if (!workflow) {
      console.error('Workflow not found:', workflowId);
      return res.status(404).json({ error: 'Workflow not found' });
    }
    
    // Get user's Clerk ID from workflow
    const { getUserById } = require('../../src/database/userService.cjs');
    const user = await getUserById(workflow.user_id);
    
    if (!user) {
      console.error('User not found for workflow');
      return res.status(404).json({ error: 'User not found' });
    }
    
    console.log('User:', user.clerk_user_id);
    
    // Execute workflow in background
    workflowExecutor.execute(workflow, user.clerk_user_id, triggerData)
      .then(result => {
        console.log('Trigger-based execution completed:', result);
      })
      .catch(error => {
        console.error('Trigger-based execution error:', error);
      });
    
    // Respond to webhook immediately
    res.json({
      success: true,
      message: 'Trigger received and workflow execution started'
    });
    
  } catch (error) {
    console.error('Error handling trigger webhook:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/workflows/:id
 * Delete a workflow and unsubscribe triggers
 */
router.delete('/api/workflows/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const workflow = await getWorkflowById(id);
    if (!workflow) {
      return res.status(404).json({ error: 'Workflow not found' });
    }
    
    // Unsubscribe from trigger if exists
    if (workflow.trigger_id) {
      try {
        await triggerManager.unsubscribe(workflow.trigger_id);
        console.log('Trigger unsubscribed:', workflow.trigger_id);
      } catch (error) {
        console.error('Failed to unsubscribe trigger:', error);
        // Continue with deletion even if unsubscribe fails
      }
    }
    
    // Delete workflow from database (cascade deletes executions and steps)
    deleteWorkflow(id);
    
    res.json({
      success: true,
      message: 'Workflow deleted successfully'
    });
    
  } catch (error) {
    console.error('Error deleting workflow:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/workflows/:id
 * Update workflow data and user inputs
 */
router.put('/api/workflows/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { workflow_data, user_inputs, title, description } = req.body;
    
    const workflow = await getWorkflowById(id);
    if (!workflow) {
      return res.status(404).json({ error: 'Workflow not found' });
    }
    
    const updateData = {};
    if (workflow_data !== undefined) updateData.workflow_json = workflow_data;
    if (user_inputs !== undefined) updateData.user_inputs = user_inputs;
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    
    const updatedWorkflow = await updateWorkflowData(id, updateData);
    
    res.json({
      success: true,
      message: 'Workflow updated successfully',
      workflow: updatedWorkflow
    });
    
  } catch (error) {
    console.error('Error updating workflow:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/workflows/:id/status
 * Update workflow status
 */
router.put('/api/workflows/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    if (!['active', 'paused', 'testing', 'error'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be one of: active, paused, testing, error' });
    }
    
    const workflow = await getWorkflowById(id);
    if (!workflow) {
      return res.status(404).json({ error: 'Workflow not found' });
    }
    
    updateWorkflowStatus(id, status);
    
    res.json({
      success: true,
      message: 'Workflow status updated successfully',
      status: status
    });
    
  } catch (error) {
    console.error('Error updating workflow status:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/executions/:id
 * Get execution details with all steps
 */
router.get('/api/executions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const execution = await getExecutionById(parseInt(id));
    
    if (!execution) {
      return res.status(404).json({ error: 'Execution not found' });
    }
    
    // Get all steps for this execution
    const steps = await getExecutionStepsByExecutionId(execution.id);
    
    res.json({
      success: true,
      execution: {
        ...execution,
        steps: steps
      }
    });
    
  } catch (error) {
    console.error('Error fetching execution:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
