const express = require('express');
const router = express.Router();
const { 
  getConnectedAccountsByUserId,
  getConnectedAccountByUserAndToolkit
} = require('../../src/database/connectedAccountService.cjs');

/**
 * GET /api/connected-accounts?userId=<userId>
 * Get all connected accounts for a user
 */
router.get('/', async (req, res) => {
  try {
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }
    
    const connectedAccounts = await getConnectedAccountsByUserId(parseInt(userId));
    res.json(connectedAccounts);
  } catch (error) {
    console.error('Error fetching connected accounts:', error);
    res.status(500).json({ error: 'Failed to fetch connected accounts' });
  }
});

/**
 * GET /api/connected-accounts/:userId/:toolkitSlug
 * Get a specific connected account for a user and toolkit
 */
router.get('/:userId/:toolkitSlug', async (req, res) => {
  try {
    const { userId, toolkitSlug } = req.params;
    
    const connectedAccount = await getConnectedAccountByUserAndToolkit(
      parseInt(userId), 
      toolkitSlug
    );
    
    if (!connectedAccount) {
      return res.status(404).json({ error: 'Connected account not found' });
    }
    
    res.json(connectedAccount);
  } catch (error) {
    console.error('Error fetching connected account:', error);
    res.status(500).json({ error: 'Failed to fetch connected account' });
  }
});

module.exports = router;

