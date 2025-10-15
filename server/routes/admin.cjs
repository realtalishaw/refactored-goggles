const express = require('express');
const router = express.Router();

// Import database models and service functions
const { 
  User, 
  ConnectedAccount, 
  AuthConfig,
  Chat,
  ChatMessage,
  Integration,
  Workflow,
  WorkflowExecution,
  WorkflowExecutionStep,
  ActivityLog,
  Feedback
} = require('../../src/database/db.cjs');

const { 
  getAllUsers,
  createUser,
  updateUser,
  getUserByClerkId
} = require('../../src/database/userService.cjs');

const {
  getAllAuthConfigs
} = require('../../src/database/authConfigService.cjs');

// Admin endpoints to view all database tables
router.get('/api/admin/users', async (req, res) => {
  try {
    const users = await getAllUsers();
    res.json({ 
      users, 
      total: users.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching all users:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all connected accounts
router.get('/api/admin/connected-accounts', async (req, res) => {
  try {
    const connectedAccounts = await ConnectedAccount.find()
      .populate('user_id', 'email first_name last_name')
      .sort({ createdAt: -1 })
      .lean();
    
    res.json({ 
      connectedAccounts, 
      total: connectedAccounts.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching connected accounts:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all auth configs
router.get('/api/admin/auth-configs', async (req, res) => {
  try {
    const authConfigs = await getAllAuthConfigs();
    res.json({ 
      authConfigs, 
      total: authConfigs.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching auth configs:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all chats
router.get('/api/admin/chats', async (req, res) => {
  try {
    const chats = await Chat.find()
      .populate('user_id', 'email first_name last_name')
      .sort({ createdAt: -1 })
      .lean();
    
    res.json({ 
      chats, 
      total: chats.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching chats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all chat messages
router.get('/api/admin/chat-messages', async (req, res) => {
  try {
    const chatMessages = await ChatMessage.find()
      .sort({ created_at: -1 })
      .lean();
    
    res.json({ 
      chatMessages, 
      total: chatMessages.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching chat messages:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all integrations
router.get('/api/admin/integrations', async (req, res) => {
  try {
    const integrations = await Integration.find()
      .sort({ name: 1 })
      .lean();
    
    res.json({ 
      integrations, 
      total: integrations.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching integrations:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all workflows
router.get('/api/admin/workflows', async (req, res) => {
  try {
    const workflows = await Workflow.find()
      .populate('user_id', 'email first_name last_name')
      .sort({ createdAt: -1 })
      .lean();
    
    res.json({ 
      workflows, 
      total: workflows.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching workflows:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all workflow executions
router.get('/api/admin/workflow-executions', async (req, res) => {
  try {
    const workflowExecutions = await WorkflowExecution.find()
      .sort({ started_at: -1 })
      .lean();
    
    // Add workflow titles by fetching workflows
    const enrichedExecutions = await Promise.all(
      workflowExecutions.map(async (execution) => {
        const workflow = await Workflow.findOne({ id: execution.workflow_id }).lean();
        return {
          ...execution,
          workflow_title: workflow ? workflow.title : null
        };
      })
    );
    
    res.json({ 
      workflowExecutions: enrichedExecutions, 
      total: enrichedExecutions.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching workflow executions:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all workflow execution steps
router.get('/api/admin/workflow-execution-steps', async (req, res) => {
  try {
    const workflowExecutionSteps = await WorkflowExecutionStep.find()
      .sort({ execution_id: -1, step_index: 1 })
      .lean();
    
    res.json({ 
      workflowExecutionSteps, 
      total: workflowExecutionSteps.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching workflow execution steps:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all activity logs
router.get('/api/admin/activity-logs', async (req, res) => {
  try {
    const activityLogs = await ActivityLog.find()
      .populate('user_id', 'email first_name last_name')
      .sort({ created_at: -1 })
      .limit(1000)
      .lean();
    
    res.json({ 
      activityLogs, 
      total: activityLogs.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching activity logs:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get database overview with table counts
router.get('/api/admin/overview', async (req, res) => {
  try {
    const safeCount = async (Model) => {
      try {
        if (!Model || typeof Model.countDocuments !== 'function') return 0;
        return await Model.countDocuments();
      } catch {
        return 0;
      }
    };

    const usersCount = await safeCount(User);
    const connectedAccountsCount = await safeCount(ConnectedAccount);
    const authConfigsCount = await safeCount(AuthConfig);
    const chatsCount = await safeCount(Chat);
    const chatMessagesCount = await safeCount(ChatMessage);
    const integrationsCount = await safeCount(Integration);
    const workflowsCount = await safeCount(Workflow);
    const workflowExecutionsCount = await safeCount(WorkflowExecution);
    const workflowExecutionStepsCount = await safeCount(WorkflowExecutionStep);
    const activityLogsCount = await safeCount(ActivityLog);
    const feedbackCount = await safeCount(Feedback);
    
    // Get feedback statistics
    const feedbackStats = Feedback && typeof Feedback.aggregate === 'function' ? await Feedback.aggregate([
      {
        $group: {
          _id: null,
          total_feedback: { $sum: 1 },
          total_positive: { $sum: '$score' },
          avg_score: { $avg: '$score' }
        }
      }
    ]) : [];
    
    const stats = feedbackStats[0] || { total_feedback: 0, total_positive: 0, avg_score: 0 };
    
    res.json({
      tables: {
        users: { count: usersCount, name: 'Users' },
        connected_accounts: { count: connectedAccountsCount, name: 'Connected Accounts' },
        auth_configs: { count: authConfigsCount, name: 'Auth Configs' },
        chats: { count: chatsCount, name: 'Chats' },
        chat_messages: { count: chatMessagesCount, name: 'Chat Messages' },
        integrations: { count: integrationsCount, name: 'Integrations' },
        workflows: { count: workflowsCount, name: 'Workflows' },
        workflow_executions: { count: workflowExecutionsCount, name: 'Workflow Executions' },
        workflow_execution_steps: { count: workflowExecutionStepsCount, name: 'Workflow Execution Steps' },
        activity_logs: { count: activityLogsCount, name: 'Activity Logs' },
        feedback: { count: feedbackCount, name: 'Feedback' }
      },
      feedbackStats: {
        total_feedback: stats.total_feedback || 0,
        total_positive: stats.total_positive || 0,
        satisfaction_percentage: Math.round((stats.avg_score || 0) * 100 * 100) / 100
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching database overview:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Clerk webhook endpoint
router.post('/api/webhooks/clerk', async (req, res) => {
  try {
    const { type, data } = req.body;
    
    // Handle user.created event
    if (type === 'user.created') {
      const { id: clerk_user_id, email_addresses, first_name, last_name } = data;
      
      const primaryEmail = email_addresses?.find((email) => email.verification?.status === 'verified')?.email_address ||
                          email_addresses?.[0]?.email_address;
      
      const userData = {
        clerk_user_id,
        email: primaryEmail,
        first_name,
        last_name
      };
      
      // Create user in our database
      const newUser = await createUser(userData);
      
      console.log('User created via webhook:', newUser);
      res.json({ success: true, user: newUser });
    }
    // Handle user.updated event
    else if (type === 'user.updated') {
      const { id: clerk_user_id, email_addresses, first_name, last_name } = data;
      
      const primaryEmail = email_addresses?.find((email) => email.verification?.status === 'verified')?.email_address ||
                          email_addresses?.[0]?.email_address;
      
      const existingUser = await getUserByClerkId(clerk_user_id);
      
      if (existingUser) {
        const updatedUser = await updateUser(existingUser.id, {
          email: primaryEmail,
          first_name,
          last_name
        });
        
        console.log('User updated via webhook:', updatedUser);
        res.json({ success: true, user: updatedUser });
      } else {
        // Create user if they don't exist
        const newUser = await createUser({
          clerk_user_id,
          email: primaryEmail,
          first_name,
          last_name
        });
        
        console.log('User created via webhook (update event):', newUser);
        res.json({ success: true, user: newUser });
      }
    }
    // Handle user.deleted event
    else if (type === 'user.deleted') {
      const { id: clerk_user_id } = data;
      const existingUser = await getUserByClerkId(clerk_user_id);
      
      if (existingUser) {
        // You might want to soft delete instead of hard delete
        // For now, we'll just log the deletion
        console.log('User deleted via webhook:', clerk_user_id);
      }
      
      res.json({ success: true });
    }
    else {
      console.log('Unhandled webhook event type:', type);
      res.json({ success: true, message: 'Event type not handled' });
    }
  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
