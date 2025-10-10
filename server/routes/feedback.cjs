const express = require('express');
const router = express.Router();
const feedbackService = require('../../src/database/feedbackService.cjs');
const userService = require('../../src/database/userService.cjs');

/**
 * POST /api/feedback
 * Create a new feedback entry
 */
router.post('/', async (req, res) => {
  try {
    const { chat_id, workflow_id, clerk_user_id, score, comment } = req.body;

    // Validate required fields
    if ((!chat_id && !workflow_id) || !clerk_user_id || score === undefined || score === null) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: either chat_id or workflow_id, clerk_user_id, score'
      });
    }

    // Validate score is 0 or 1
    if (score !== 0 && score !== 1) {
      return res.status(400).json({
        success: false,
        error: 'Score must be 0 (thumbs down) or 1 (thumbs up)'
      });
    }

    // Get user ID from clerk_user_id
    const user = await userService.getUserByClerkId(clerk_user_id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Create feedback
    const feedback = await feedbackService.createFeedback(
      chat_id || null,
      workflow_id || null,
      user.id,
      score,
      comment || null
    );

    res.json({
      success: true,
      feedback
    });
  } catch (error) {
    console.error('Error creating feedback:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/feedback/chat/:chatId
 * Get feedback for a specific chat
 */
router.get('/chat/:chatId', async (req, res) => {
  try {
    const { chatId } = req.params;

    const feedback = await feedbackService.getFeedbackByChatId(parseInt(chatId));

    res.json({
      success: true,
      feedback
    });
  } catch (error) {
    console.error('Error fetching feedback:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/feedback/stats
 * Get feedback statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const stats = await feedbackService.getFeedbackStats();

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    console.error('Error fetching feedback stats:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/feedback
 * Get all feedback (for admin)
 */
router.get('/', async (req, res) => {
  try {
    const feedback = await feedbackService.getAllFeedback();

    res.json({
      success: true,
      feedback,
      total: feedback.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching all feedback:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;

