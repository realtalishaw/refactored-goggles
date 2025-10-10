const express = require('express');
const db = require('../database/db.cjs');
const { IntegrationService } = require('../services/integrationService.cjs');

const router = express.Router();

// Initialize integration service with existing database connection
const integrationService = new IntegrationService(db);

/**
 * GET /api/integrations
 * Get all integrations (cached or from API)
 */
router.get('/', async (req, res) => {
  try {
    console.log('📦 Fetching integrations...');
    const integrations = await integrationService.getIntegrations();
    
    res.json({
      success: true,
      items: integrations,
      count: integrations.length,
      cached: true
    });
  } catch (error) {
    console.error('Error fetching integrations:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch integrations'
    });
  }
});

/**
 * GET /api/integrations/refresh
 * Force refresh the integrations cache
 */
router.get('/refresh', async (req, res) => {
  try {
    console.log('🔄 Refreshing integrations cache...');
    const integrations = await integrationService.refreshCache();
    
    res.json({
      success: true,
      items: integrations,
      count: integrations.length,
      message: 'Cache refreshed successfully'
    });
  } catch (error) {
    console.error('Error refreshing integrations cache:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to refresh integrations cache'
    });
  }
});

/**
 * GET /api/integrations/count
 * Get the number of cached integrations
 */
router.get('/count', async (req, res) => {
  try {
    const count = await integrationService.getIntegrationCount();
    
    res.json({
      success: true,
      count: count
    });
  } catch (error) {
    console.error('Error getting integration count:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to get integration count'
    });
  }
});

/**
 * GET /api/integrations/search
 * Search integrations by name or category
 */
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required'
      });
    }

    const integrations = await integrationService.searchIntegrations(q);
    
    res.json({
      success: true,
      items: integrations,
      count: integrations.length,
      query: q
    });
  } catch (error) {
    console.error('Error searching integrations:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to search integrations'
    });
  }
});

/**
 * GET /api/integrations/cache-status
 * Get cache status information
 */
router.get('/cache-status', async (req, res) => {
  try {
    const isFresh = await integrationService.isCacheFresh();
    const count = await integrationService.getIntegrationCount();
    
    res.json({
      success: true,
      isFresh: isFresh,
      count: count,
      cacheExists: count > 0
    });
  } catch (error) {
    console.error('Error getting cache status:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to get cache status'
    });
  }
});

module.exports = router;
