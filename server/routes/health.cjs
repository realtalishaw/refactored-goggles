const express = require('express');
const router = express.Router();

// Import service functions for test endpoint
const {
  getUserByClerkId
} = require('../../src/database/userService.cjs');
const {
  generateChatName
} = require('../../src/services/chatNamingService.cjs');

// Health check endpoint
router.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Test endpoint for debugging
router.post('/api/test', (req, res) => {
  try {
    console.log('=== TEST ENDPOINT ===');
    console.log('Body:', req.body);
    
    const { message, userId } = req.body;
    
    // Test database functions
    console.log('Testing database functions...');
    console.log('getUserByClerkId:', typeof getUserByClerkId);
    
    // Test generateChatName
    console.log('Testing generateChatName...');
    generateChatName(message).then(chatName => {
      console.log('Generated chat name:', chatName);
      res.json({ 
        success: true, 
        chatName,
        message: 'Test completed successfully' 
      });
    }).catch(error => {
      console.error('Error in generateChatName:', error);
      res.status(500).json({ error: 'Error in generateChatName', details: error.message });
    });
    
  } catch (error) {
    console.error('Error in test endpoint:', error);
    res.status(500).json({ error: 'Test failed', details: error.message });
  }
});

module.exports = router;
