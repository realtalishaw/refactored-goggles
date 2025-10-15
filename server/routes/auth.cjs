const express = require('express');
const router = express.Router();

// Import service functions
const {
  getAllAuthConfigs,
  getAuthConfigByToolkitSlug,
  getAuthConfigByComposioId,
  createAuthConfig
} = require('../../src/database/authConfigService.cjs');
const {
  createConnectedAccount,
  getConnectedAccountsByUserId,
  getConnectedAccountByUserAndToolkit,
  deleteConnectedAccount
} = require('../../src/database/connectedAccountService.cjs');
const {
  getUserByClerkId
} = require('../../src/database/userService.cjs');

// Use dynamic import for ComposioService due to ESM issues
let ComposioService;

// Function to load ComposioService dynamically
async function loadComposioService() {
  if (!ComposioService) {
    try {
      const module = await import('../../src/services/composioService.cjs');
      ComposioService = module.ComposioService;
      console.log('ComposioService loaded successfully');
    } catch (error) {
      console.error('Error loading ComposioService:', error);
      throw new Error('Failed to load ComposioService');
    }
  }
  return ComposioService;
}

// Get all auth configs
router.get('/api/auth-configs', async (req, res) => {
  try {
    const authConfigs = await getAllAuthConfigs();
    res.json({ authConfigs, total: authConfigs.length });
  } catch (error) {
    console.error('Error fetching auth configs:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get connected accounts for a user
router.get('/api/users/:clerk_user_id/connected-accounts', async (req, res) => {
  try {
    const { clerk_user_id } = req.params;
    
    // Get user from our database
    const user = await getUserByClerkId(clerk_user_id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const connectedAccounts = await getConnectedAccountsByUserId(user.id);
    res.json({ connectedAccounts, total: connectedAccounts.length });
  } catch (error) {
    console.error('Error fetching connected accounts:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Initiate app connection (real Composio integration)
router.post('/api/users/:clerk_user_id/connect-app', async (req, res) => {
  try {
    console.log('=== CONNECT APP REQUEST ===');
    console.log('Params:', req.params);
    console.log('Body:', req.body);
    
    const { clerk_user_id } = req.params;
    const { toolkit_slug, toolkit_name, chat_id } = req.body;
    
    if (!toolkit_slug) {
      console.log('Error: toolkit_slug is required');
      return res.status(400).json({ error: 'toolkit_slug is required' });
    }
    
    // Get user from our database
    const user = await getUserByClerkId(clerk_user_id);
    console.log('User found:', user);
    
    if (!user) {
      console.log('Error: User not found');
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Check if user already has this app connected
    const existingConnection = await getConnectedAccountByUserAndToolkit(user.id, toolkit_slug);
    console.log('Existing connection:', existingConnection);
    
    if (existingConnection) {
      console.log('Error: App already connected');
      return res.status(400).json({ error: 'App already connected' });
    }
    
    // Load ComposioService
    const ComposioServiceInstance = await loadComposioService();
    
    // Get or create auth config
    let authConfig = await getAuthConfigByToolkitSlug(toolkit_slug);
    
    if (!authConfig) {
      console.log('Creating new auth config for:', toolkit_slug);
      
      try {
        console.log('=== CREATING AUTH CONFIG FOR TOOLKIT ===');
        console.log('Toolkit slug:', toolkit_slug);
        console.log('Toolkit name:', toolkit_name);
        
        // Create auth config via Composio API
        const composioResponse = await ComposioServiceInstance.createAuthConfig(toolkit_slug);
        console.log('Composio auth config response:', composioResponse);
      
        // Determine the correct auth scheme based on the app type
        let authScheme = 'OAUTH2'; // Default
        
        // Special handling for known API key apps
        const apiKeyApps = ['openai', 'anthropic', 'groq', 'cohere'];
        if (apiKeyApps.includes(toolkit_slug.toLowerCase())) {
          authScheme = 'API_KEY';
        } else {
          // Extract auth scheme from Composio response
          authScheme = composioResponse.auth_config?.authScheme || 
                      composioResponse.auth_config?.auth_scheme || 
                      composioResponse.auth_scheme || 
                      composioResponse.authScheme || 
                      'OAUTH2';
        }
        
        console.log('Determined auth scheme for', toolkit_slug, ':', authScheme);
        
        // Validate auth scheme is not null/undefined
        if (!authScheme) {
          console.error('Error: auth_scheme is null/undefined for', toolkit_slug);
          throw new Error(`Failed to determine authentication scheme for ${toolkit_slug}`);
        }
        
        // Store in our database - handle both SDK and REST API response formats
        const authConfigData = composioResponse.auth_config ? {
          // SDK response format (existing config)
          composio_auth_config_id: composioResponse.auth_config.id,
          toolkit_slug,
          toolkit_name: toolkit_name || composioResponse.toolkit?.name || toolkit_name,
          auth_scheme: authScheme,
          is_composio_managed: composioResponse.auth_config.isComposioManaged
        } : {
          // REST API response format (new config)
          composio_auth_config_id: composioResponse.auth_config?.id || composioResponse.id || composioResponse.auth_config_id,
          toolkit_slug,
          toolkit_name: toolkit_name || composioResponse.toolkit?.name || composioResponse.name || toolkit_name,
          auth_scheme: authScheme,
          is_composio_managed: composioResponse.auth_config?.is_composio_managed !== undefined ? composioResponse.auth_config.is_composio_managed : (composioResponse.is_composio_managed !== undefined ? composioResponse.is_composio_managed : (composioResponse.isComposioManaged !== undefined ? composioResponse.isComposioManaged : true))
        };
        
        console.log('Auth config data to be stored:', JSON.stringify(authConfigData, null, 2));
        
        // Validate all required fields are present
        if (!authConfigData.composio_auth_config_id) {
          console.error('Error: composio_auth_config_id is missing');
          throw new Error('Failed to get Composio auth config ID');
        }
        if (!authConfigData.auth_scheme) {
          console.error('Error: auth_scheme is missing');
          throw new Error('Failed to determine authentication scheme');
        }
        
        authConfig = await createAuthConfig(authConfigData);
      } catch (error) {
        console.error('Error creating auth config:', error);
        
        // Check if it's a "no default auth config" error
        if (error.message && (error.message.includes('Default auth config not found') || error.message.includes('Failed to create auth config'))) {
          return res.status(400).json({ 
            error: `This app (${toolkit_name || toolkit_slug}) is not available for connection. It may not support OAuth authentication or may not be configured in Composio.`,
            code: 'NO_AUTH_CONFIG'
          });
        }
        
        // For other errors, return generic error
        return res.status(500).json({ 
          error: 'Failed to set up authentication for this app. Please try again later.',
          code: 'AUTH_CONFIG_ERROR'
        });
      }
    }
    
    console.log('Auth config:', authConfig);
    
    // Initiate connection via Composio
    // Include chat_id in callback URL if provided
    let callbackUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/callback?clerk_user_id=${clerk_user_id}`;
    if (chat_id) {
      callbackUrl += `&chat_id=${chat_id}`;
      console.log('Including chat_id in callback URL:', chat_id);
    }
    console.log('Full callback URL:', callbackUrl);
    
    const connectionRequest = await ComposioServiceInstance.initiateAccountConnection(
      clerk_user_id,
      authConfig.composio_auth_config_id,
      callbackUrl
    );
    
    console.log('Connection request:', connectionRequest);
    
    // Return redirect URL for OAuth flow
    res.json({ 
      redirect_url: connectionRequest.redirect_url,
      connection_request_id: connectionRequest.id,
      auth_config_id: authConfig.composio_auth_config_id
    });
    
  } catch (error) {
    console.error('=== ERROR INITIATING APP CONNECTION ===');
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    console.error('Full error object:', error);
    console.error('=========================================');
    
    // Return detailed error information for debugging
    res.status(500).json({ 
      error: 'Internal server error',
      details: error.message,
      code: 'CONNECTION_ERROR'
    });
  }
});

// Handle OAuth callback (real Composio integration)
router.get('/api/oauth/callback', async (req, res) => {
  try {
    console.log('=== OAUTH CALLBACK GET REQUEST ===');
    console.log('Query params:', req.query);
    
    const { connection_request_id, connected_account_id, clerk_user_id } = req.query;
    
    console.log('Connection request ID:', connection_request_id);
    console.log('Connected account ID:', connected_account_id);
    console.log('Clerk user ID:', clerk_user_id);
    
    if (!clerk_user_id) {
      console.log('Error: Missing clerk_user_id');
      return res.status(400).json({ error: 'clerk_user_id is required' });
    }
    
    // Load ComposioService
    const ComposioServiceInstance = await loadComposioService();
    
    let connectedAccount;
    
    // If we have a connected_account_id, the connection is already complete
    if (connected_account_id) {
      console.log('Connection already complete, fetching account details:', connected_account_id);
      connectedAccount = await ComposioServiceInstance.getConnectedAccount(connected_account_id);
      console.log('Connected account from Composio:', connectedAccount);
    } else if (connection_request_id) {
      // Wait for connection to be established
      console.log('Waiting for connection:', connection_request_id);
      connectedAccount = await ComposioServiceInstance.waitForConnection(connection_request_id);
      console.log('Connected account from Composio:', connectedAccount);
    } else {
      console.log('Error: Missing connection_request_id or connected_account_id');
      return res.status(400).json({ error: 'connection_request_id or connected_account_id is required' });
    }
    
    // Get user from our database
    const user = await getUserByClerkId(clerk_user_id);
    if (!user) {
      console.log('Error: User not found');
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Get auth config - try different possible field names
    const authConfigId = connectedAccount.authConfig?.id || connectedAccount.auth_config_id;
    console.log('Looking for auth config with ID:', authConfigId);
    console.log('Connected account authConfig:', connectedAccount.authConfig);
    console.log('Connected account auth_config_id:', connectedAccount.auth_config_id);
    
    const authConfig = await getAuthConfigByComposioId(authConfigId);
    if (!authConfig) {
      console.log('Error: Auth config not found for:', authConfigId);
      console.log('Available auth config IDs in database:');
      const allAuthConfigs = await getAllAuthConfigs();
      console.log(allAuthConfigs.map(ac => ac.composio_auth_config_id));
      return res.status(404).json({ error: 'Auth config not found' });
    }
    
    // Store connected account in our database
    const newConnectedAccount = await createConnectedAccount({
      user_id: user.id,
      composio_account_id: connectedAccount.id,
      toolkit_slug: authConfig.toolkit_slug,
      toolkit_name: authConfig.toolkit_name,
      auth_config_id: authConfigId,
      status: 'active'
    });
    
    console.log('Created connected account in database:', newConnectedAccount);
    
    // Check if this is a request from the frontend (has Accept: application/json header)
    const isFrontendRequest = req.headers.accept && req.headers.accept.includes('application/json');
    
    // Determine redirect URL based on chat_id
    const chatId = req.query.chat_id;
    let redirectUrl;
    
    if (chatId) {
      // Redirect back to the specific chat
      redirectUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/chat/${chatId}?app_connected=${authConfig.toolkit_slug}`;
    } else {
      // Default to apps page
      redirectUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/apps?connected=true`;
    }
    
    console.log('Redirecting to:', redirectUrl);
    
    if (isFrontendRequest) {
      // Return JSON response for frontend requests
      res.json({ 
        success: true, 
        connected_account: newConnectedAccount,
        redirect_url: redirectUrl
      });
    } else {
      // Redirect to frontend page for direct browser requests
      res.redirect(redirectUrl);
    }
    
  } catch (error) {
    console.error('Error handling OAuth callback:', error);
    
    // Check if this is a request from the frontend (has Accept: application/json header)
    const isFrontendRequest = req.headers.accept && req.headers.accept.includes('application/json');
    
    if (isFrontendRequest) {
      // Return JSON error response for frontend requests
      res.status(500).json({ 
        success: false, 
        error: error.message || 'Failed to handle OAuth callback',
        redirect_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/apps?error=true`
      });
    } else {
      // Redirect to frontend apps page for direct browser requests
      res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:5173'}/apps?error=true`);
    }
  }
});

router.post('/api/oauth/callback', async (req, res) => {
  try {
    console.log('=== OAUTH CALLBACK REQUEST ===');
    console.log('Body:', req.body);
    console.log('Query params:', req.query);
    
    const { connection_request_id, clerk_user_id } = req.body;
    const { connection_request_id: queryConnectionId, clerk_user_id: queryClerkId } = req.query;
    
    // Try to get connection_request_id from body or query params
    const finalConnectionId = connection_request_id || queryConnectionId;
    const finalClerkId = clerk_user_id || queryClerkId;
    
    console.log('Final connection_request_id:', finalConnectionId);
    console.log('Final clerk_user_id:', finalClerkId);
    
    if (!finalConnectionId || !finalClerkId) {
      console.log('Error: Missing required parameters');
      return res.status(400).json({ error: 'connection_request_id and clerk_user_id are required' });
    }
    
    // Load ComposioService
    const ComposioServiceInstance = await loadComposioService();
    
    // Wait for connection to be established
    console.log('Waiting for connection:', finalConnectionId);
    const connectedAccount = await ComposioServiceInstance.waitForConnection(finalConnectionId);
    console.log('Connected account from Composio:', connectedAccount);
    
    // Get user from our database
    const user = await getUserByClerkId(finalClerkId);
    if (!user) {
      console.log('Error: User not found');
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Get auth config
    const authConfig = await getAuthConfigByComposioId(connectedAccount.auth_config_id);
    if (!authConfig) {
      console.log('Error: Auth config not found for:', connectedAccount.auth_config_id);
      return res.status(404).json({ error: 'Auth config not found' });
    }
    
    // Store connected account in our database
    const newConnectedAccount = await createConnectedAccount({
      user_id: user.id,
      composio_account_id: connectedAccount.id,
      toolkit_slug: authConfig.toolkit_slug,
      toolkit_name: authConfig.toolkit_name,
      auth_config_id: connectedAccount.auth_config_id,
      status: 'active'
    });
    
    console.log('Created connected account in database:', newConnectedAccount);
    
    res.json({ 
      success: true, 
      connected_account: newConnectedAccount,
      redirect_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/apps`
    });
  } catch (error) {
    console.error('Error handling OAuth callback:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Disconnect an app (real Composio integration)
router.delete('/api/users/:clerk_user_id/connected-accounts/:account_id', async (req, res) => {
  try {
    console.log('=== DISCONNECT APP REQUEST ===');
    console.log('Params:', req.params);
    
    const { clerk_user_id, account_id } = req.params;
    
    // Get user from our database
    const user = await getUserByClerkId(clerk_user_id);
    console.log('User found:', user);
    
    if (!user) {
      console.log('Error: User not found');
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Get connected account
    const connectedAccount = getConnectedAccountByUserId(user.id).find(
      acc => acc.composio_account_id === account_id
    );
    
    console.log('Connected account to delete:', connectedAccount);
    
    if (!connectedAccount) {
      console.log('Error: Connected account not found');
      return res.status(404).json({ error: 'Connected account not found' });
    }
    
    // Load ComposioService
    const ComposioServiceInstance = await loadComposioService();
    
    // Disconnect from Composio
    console.log('Disconnecting from Composio:', account_id);
    await ComposioServiceInstance.disconnectAccount(account_id);
    console.log('Successfully disconnected from Composio');
    
    // Remove from our database
    const deleted = await deleteConnectedAccount(connectedAccount.id);
    console.log('Delete result from database:', deleted);
    
    if (deleted) {
      res.json({ success: true, message: 'App disconnected successfully' });
    } else {
      res.status(500).json({ error: 'Failed to disconnect app' });
    }
  } catch (error) {
    console.error('Error disconnecting app:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
