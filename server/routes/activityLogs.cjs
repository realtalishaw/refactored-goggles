const express = require('express');
const router = express.Router();
const {
  createActivityLog,
  getActivityLogById,
  getActivityLogsByUserId,
  updateActivityLog,
  getActivityLogStats
} = require('../../src/database/activityLogService.cjs');
const { getUserByClerkId } = require('../../src/database/userService.cjs');

/**
 * GET /api/activity-logs - Get activity logs for user
 */
router.get('/api/activity-logs', async (req, res) => {
  try {
    const clerkUserId = req.headers.authorization?.replace('Bearer ', '');
    
    if (!clerkUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Get user from database
    const user = await getUserByClerkId(clerkUserId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Parse query parameters
    const {
      limit = 50,
      offset = 0,
      log_type,
      status,
      toolkit_slug,
      workflow_id,
      search
    } = req.query;

    const options = {
      limit: parseInt(limit),
      offset: parseInt(offset),
      log_type,
      status,
      toolkit_slug,
      workflow_id,
      search
    };

    // Get activity logs
    const result = await getActivityLogsByUserId(user.id, options);

    res.json(result);
  } catch (error) {
    console.error('Error fetching activity logs:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/activity-logs/:id - Get specific activity log
 */
router.get('/api/activity-logs/:id', async (req, res) => {
  try {
    const clerkUserId = req.headers.authorization?.replace('Bearer ', '');
    
    if (!clerkUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Get user from database
    const user = await getUserByClerkId(clerkUserId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { id } = req.params;

    // Get activity log
    const log = await getActivityLogById(id);
    
    if (!log) {
      return res.status(404).json({ error: 'Activity log not found' });
    }

    // Verify user owns this log
    if (log.user_id !== user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json(log);
  } catch (error) {
    console.error('Error fetching activity log:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/activity-logs - Create new activity log
 */
router.post('/api/activity-logs', async (req, res) => {
  try {
    const clerkUserId = req.headers.authorization?.replace('Bearer ', '');
    
    if (!clerkUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Get user from database
    const user = await getUserByClerkId(clerkUserId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const logData = {
      ...req.body,
      user_id: user.id
    };

    // Create activity log
    const log = await createActivityLog(logData);

    res.status(201).json(log);
  } catch (error) {
    console.error('Error creating activity log:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/activity-logs/:id - Update activity log
 */
router.put('/api/activity-logs/:id', async (req, res) => {
  try {
    const clerkUserId = req.headers.authorization?.replace('Bearer ', '');
    
    if (!clerkUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Get user from database
    const user = await getUserByClerkId(clerkUserId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { id } = req.params;

    // Get existing log to verify ownership
    const existingLog = await getActivityLogById(id);
    if (!existingLog) {
      return res.status(404).json({ error: 'Activity log not found' });
    }

    // Verify user owns this log
    if (existingLog.user_id !== user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Update activity log
    const updatedLog = await updateActivityLog(id, req.body);

    res.json(updatedLog);
  } catch (error) {
    console.error('Error updating activity log:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/activity-logs/stats - Get activity log statistics
 */
router.get('/api/activity-logs/stats', async (req, res) => {
  try {
    const clerkUserId = req.headers.authorization?.replace('Bearer ', '');
    
    if (!clerkUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Get user from database
    const user = await getUserByClerkId(clerkUserId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { timeframe = 'day' } = req.query;

    // Get statistics
    const stats = await getActivityLogStats(user.id, timeframe);

    res.json(stats);
  } catch (error) {
    console.error('Error fetching activity log stats:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
