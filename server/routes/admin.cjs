const express = require('express');
const router = express.Router();

// Import database and service functions
const db = require('../../src/database/db.cjs');
const { 
  getAllUsers
} = require('../../src/database/userService.cjs');
const {
  getAllAuthConfigs
} = require('../../src/database/authConfigService.cjs');
const {
  createUser,
  updateUser,
  getUserByClerkId
} = require('../../src/database/userService.cjs');

// Admin endpoints to view all database tables
router.get('/api/admin/users', (req, res) => {
  try {
    const users = getAllUsers();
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
router.get('/api/admin/connected-accounts', (req, res) => {
  try {
    const connectedAccounts = db.prepare(`
      SELECT ca.*, u.email, u.first_name, u.last_name 
      FROM connected_accounts ca 
      JOIN users u ON ca.user_id = u.id 
      ORDER BY ca.created_at DESC
    `).all();
    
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
router.get('/api/admin/auth-configs', (req, res) => {
  try {
    const authConfigs = getAllAuthConfigs();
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
router.get('/api/admin/chats', (req, res) => {
  try {
    const chats = db.prepare(`
      SELECT c.*, u.email, u.first_name, u.last_name 
      FROM chats c 
      JOIN users u ON c.user_id = u.id 
      ORDER BY c.created_at DESC
    `).all();
    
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
router.get('/api/admin/chat-messages', (req, res) => {
  try {
    const chatMessages = db.prepare(`
      SELECT * FROM chat_messages 
      ORDER BY created_at DESC
    `).all();
    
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
router.get('/api/admin/integrations', (req, res) => {
  try {
    const integrations = db.prepare(`
      SELECT * FROM integrations 
      ORDER BY name ASC
    `).all();
    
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
router.get('/api/admin/workflows', (req, res) => {
  try {
    const workflows = db.prepare(`
      SELECT w.*, u.email, u.first_name, u.last_name 
      FROM workflows w 
      JOIN users u ON w.user_id = u.id 
      ORDER BY w.created_at DESC
    `).all();
    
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
router.get('/api/admin/workflow-executions', (req, res) => {
  try {
    const workflowExecutions = db.prepare(`
      SELECT we.*, w.title as workflow_title 
      FROM workflow_executions we 
      JOIN workflows w ON we.workflow_id = w.id 
      ORDER BY we.started_at DESC
    `).all();
    
    res.json({ 
      workflowExecutions, 
      total: workflowExecutions.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching workflow executions:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all workflow execution steps
router.get('/api/admin/workflow-execution-steps', (req, res) => {
  try {
    const workflowExecutionSteps = db.prepare(`
      SELECT * FROM workflow_execution_steps 
      ORDER BY execution_id DESC, step_index ASC
    `).all();
    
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
router.get('/api/admin/activity-logs', (req, res) => {
  try {
    const activityLogs = db.prepare(`
      SELECT al.*, u.email, u.first_name, u.last_name 
      FROM activity_logs al 
      JOIN users u ON al.user_id = u.id 
      ORDER BY al.created_at DESC
      LIMIT 1000
    `).all();
    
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
router.get('/api/admin/overview', (req, res) => {
  try {
    const usersCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
    const connectedAccountsCount = db.prepare('SELECT COUNT(*) as count FROM connected_accounts').get().count;
    const authConfigsCount = db.prepare('SELECT COUNT(*) as count FROM auth_configs').get().count;
    const chatsCount = db.prepare('SELECT COUNT(*) as count FROM chats').get().count;
    const chatMessagesCount = db.prepare('SELECT COUNT(*) as count FROM chat_messages').get().count;
    const integrationsCount = db.prepare('SELECT COUNT(*) as count FROM integrations').get().count;
    const workflowsCount = db.prepare('SELECT COUNT(*) as count FROM workflows').get().count;
    const workflowExecutionsCount = db.prepare('SELECT COUNT(*) as count FROM workflow_executions').get().count;
    const workflowExecutionStepsCount = db.prepare('SELECT COUNT(*) as count FROM workflow_execution_steps').get().count;
    const activityLogsCount = db.prepare('SELECT COUNT(*) as count FROM activity_logs').get().count;
    const feedbackCount = db.prepare('SELECT COUNT(*) as count FROM feedback').get().count;
    
    // Get feedback statistics
    const feedbackStats = db.prepare(`
      SELECT 
        COUNT(*) as total_feedback,
        SUM(score) as total_positive,
        ROUND(AVG(score) * 100, 2) as satisfaction_percentage
      FROM feedback
    `).get();
    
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
        total_feedback: feedbackStats.total_feedback || 0,
        total_positive: feedbackStats.total_positive || 0,
        satisfaction_percentage: feedbackStats.satisfaction_percentage || 0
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
      const newUser = createUser(userData);
      
      console.log('User created via webhook:', newUser);
      res.json({ success: true, user: newUser });
    }
    // Handle user.updated event
    else if (type === 'user.updated') {
      const { id: clerk_user_id, email_addresses, first_name, last_name } = data;
      
      const primaryEmail = email_addresses?.find((email) => email.verification?.status === 'verified')?.email_address ||
                          email_addresses?.[0]?.email_address;
      
      const existingUser = getUserByClerkId(clerk_user_id);
      
      if (existingUser) {
        const updatedUser = updateUser(existingUser.id, {
          email: primaryEmail,
          first_name,
          last_name
        });
        
        console.log('User updated via webhook:', updatedUser);
        res.json({ success: true, user: updatedUser });
      } else {
        // Create user if they don't exist
        const newUser = createUser({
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
      const existingUser = getUserByClerkId(clerk_user_id);
      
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
