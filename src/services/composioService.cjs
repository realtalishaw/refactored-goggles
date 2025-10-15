// Use dynamic import for Composio SDK due to ESM issues
let Composio;
let composio;

// Initialize Composio client dynamically
async function initializeComposio() {
  if (!Composio) {
    const composioModule = await import('@composio/core');
    Composio = composioModule.Composio;
    composio = new Composio({
      apiKey: process.env.COMPOSIO_API_KEY || process.env.VITE_COMPOSIO_API_KEY || 'your_api_key_here',
      baseURL: 'https://backend.composio.dev'
    });
  }
  return composio;
}

class ComposioService {
  /**
   * Get all available integrations from Composio
   */
  static async getIntegrations() {
    try {
      const composioClient = await initializeComposio();
      const integrations = await composioClient.toolkits.list();
      
      return integrations.map((integration) => ({
        id: integration.id || integration.slug,
        name: integration.name || integration.title,
        description: integration.description || integration.summary || 'No description available',
        logo: integration.logo || integration.icon || '🔧',
        category: integration.category || 'other-/-miscellaneous',
        slug: integration.slug || integration.id,
        isConnected: false // Will be updated based on user's connected accounts
      }));
    } catch (error) {
      console.error('Error fetching integrations from Composio:', error);
      throw new Error('Failed to fetch integrations');
    }
  }

  /**
   * Get toolkit details to determine available authentication schemes
   */
  static async getToolkitDetails(toolkitSlug) {
    try {
      const url = `https://backend.composio.dev/api/v3/toolkits/${toolkitSlug}`;
      console.log('Fetching toolkit details from:', url);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'x-api-key': process.env.COMPOSIO_API_KEY || process.env.VITE_COMPOSIO_API_KEY,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('Toolkit details response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Toolkit details error response:', errorText);
        throw new Error(`Failed to get toolkit details: ${response.status} - ${errorText}`);
      }
      
      const data = await response.json();
      console.log('Toolkit details data:', data);
      return data;
    } catch (error) {
      console.error('Error getting toolkit details for', toolkitSlug, ':', error);
      throw error;
    }
  }

  /**
   * Create an auth config for a toolkit using REST API
   */
  static async createAuthConfig(toolkitSlug) {
    try {
      const composioClient = await initializeComposio();
      
      // First, check if auth config already exists
      const existingConfigs = await composioClient.authConfigs.list();
      console.log('Existing auth configs:', existingConfigs);
      
      // Look for existing config for this toolkit
      const existingConfig = existingConfigs.items?.find(config => 
        config.toolkit && config.toolkit.slug === toolkitSlug
      );
      
      if (existingConfig) {
        console.log('Found existing auth config:', existingConfig);
        return {
          auth_config: existingConfig,
          toolkit: existingConfig.toolkit
        };
      }
      
      // Get toolkit details to determine authentication scheme
      console.log('=== GETTING TOOLKIT DETAILS ===');
      console.log('Toolkit slug:', toolkitSlug);
      const toolkitDetails = await this.getToolkitDetails(toolkitSlug);
      console.log('Toolkit details response:', JSON.stringify(toolkitDetails, null, 2));
      console.log('Composio managed schemes:', toolkitDetails.composio_managed_auth_schemes);
      console.log('Auth config details:', toolkitDetails.auth_config_details);
      console.log('================================');
      
      // Determine the best authentication scheme
      let authScheme = 'OAUTH2'; // Default
      let authConfigBody = {
        toolkit: {
          slug: toolkitSlug
        }
      };
      
      // Special handling for known API key apps
      const apiKeyApps = ['openai', 'anthropic', 'groq', 'cohere'];
      if (apiKeyApps.includes(toolkitSlug.toLowerCase())) {
        console.log('Using API_KEY for known API key app:', toolkitSlug);
        authScheme = 'API_KEY';
        
        // Add API key auth config
        authConfigBody.auth_config = {
          type: 'use_custom_auth',
          authScheme: 'API_KEY'
        };
      } else if (toolkitDetails.composio_managed_auth_schemes && 
          toolkitDetails.composio_managed_auth_schemes.includes('OAUTH2')) {
        console.log('Using OAuth2 (composio managed)');
        authScheme = 'OAUTH2';
        
        // Add OAuth2 auth config
        authConfigBody.auth_config = {
          type: 'use_composio_managed_auth',
          authScheme: 'OAUTH2'
        };
      } else if (toolkitDetails.auth_config_details && toolkitDetails.auth_config_details.length > 0) {
        // Use the first available auth scheme
        const firstAuthDetail = toolkitDetails.auth_config_details[0];
        authScheme = firstAuthDetail.mode;
        console.log('Using custom auth scheme:', authScheme);
        
        // Add custom auth config
        authConfigBody.auth_config = {
          type: 'use_custom_auth',
          authScheme: authScheme
        };
      } else {
        throw new Error(`No supported authentication schemes found for ${toolkitSlug}`);
      }
      
      // Create new auth config using REST API
      console.log('=== CREATING AUTH CONFIG ===');
      console.log('Toolkit slug:', toolkitSlug);
      console.log('Auth scheme:', authScheme);
      console.log('Auth config body:', JSON.stringify(authConfigBody, null, 2));
      
      const url = 'https://backend.composio.dev/api/v3/auth_configs';
      const options = {
        method: 'POST',
        headers: {
          'x-api-key': process.env.COMPOSIO_API_KEY || process.env.VITE_COMPOSIO_API_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(authConfigBody)
      };
      
      console.log('REST API URL:', url);
      console.log('REST API headers:', options.headers);
      console.log('REST API body:', options.body);
      console.log('============================');
      
      try {
        const response = await fetch(url, options);
        const data = await response.json();
        
        console.log('REST API response status:', response.status);
        console.log('REST API response data:', data);
        
        if (!response.ok) {
          throw new Error(`REST API Error: ${response.status} - ${JSON.stringify(data)}`);
        }
        
        return data;
      } catch (error) {
        console.error('REST API create failed:', error);
        throw error;
      }
    } catch (error) {
      console.error('Error creating auth config:', error);
      throw new Error(`Failed to create auth config for ${toolkitSlug}`);
    }
  }

  /**
   * Get existing auth configs
   */
  static async getAuthConfigs(toolkitSlug) {
    try {
      const params = new URLSearchParams();
      if (toolkitSlug) {
        params.append('toolkit_slug', toolkitSlug);
      }
      
      const response = await fetch(`https://backend.composio.dev/api/auth-configs?${params}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${process.env.COMPOSIO_API_KEY || process.env.VITE_COMPOSIO_API_KEY}`
        }
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`API Error: ${response.status} - ${JSON.stringify(errorData)}`);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching auth configs:', error);
      throw new Error('Failed to fetch auth configs');
    }
  }

  /**
   * Initiate account connection using Connect Link
   */
  static async initiateAccountConnection(userId, authConfigId, callbackUrl) {
    try {
      const composioClient = await initializeComposio();
      const connectionRequest = await composioClient.connectedAccounts.link(
        userId,
        authConfigId,
        {
          callbackUrl: callbackUrl || `${process.env.FRONTEND_URL || 'http://localhost:5173'}/callback`
        }
      );
      
      console.log('Connection request created:', connectionRequest);
      return {
        redirect_url: connectionRequest.redirectUrl,
        id: connectionRequest.id
      };
    } catch (error) {
      console.error('Error initiating account connection:', error);
      throw new Error('Failed to initiate account connection');
    }
  }

  /**
   * Wait for connection to be established
   */
  static async waitForConnection(connectionRequestId) {
    try {
      const composioClient = await initializeComposio();
      const connectedAccount = await composioClient.connectedAccounts.waitForConnection(connectionRequestId);
      return connectedAccount;
    } catch (error) {
      console.error('Error waiting for connection:', error);
      throw new Error('Failed to establish connection');
    }
  }

  /**
   * Get connected account details
   */
  static async getConnectedAccount(accountId) {
    try {
      const composioClient = await initializeComposio();
      const connectedAccount = await composioClient.connectedAccounts.get(accountId);
      return connectedAccount;
    } catch (error) {
      console.error('Error getting connected account:', error);
      throw new Error('Failed to get connected account');
    }
  }

  /**
   * Get connected accounts for a user
   */
  static async getConnectedAccounts(userId) {
    try {
      const composioClient = await initializeComposio();
      const accounts = await composioClient.connectedAccounts.list({ userId });
      return accounts.items || [];
    } catch (error) {
      console.error('Error fetching connected accounts:', error);
      throw new Error('Failed to fetch connected accounts');
    }
  }

  /**
   * Disconnect an account
   */
  static async disconnectAccount(accountId) {
    try {
      const composioClient = await initializeComposio();
      await composioClient.connectedAccounts.delete(accountId);
      return true;
    } catch (error) {
      console.error('Error disconnecting account:', error);
      throw new Error('Failed to disconnect account');
    }
  }

  /**
   * Get tools available for a user based on their connected accounts
   */
  static async getUserTools(userId) {
    try {
      const composioClient = await initializeComposio();
      const tools = await composioClient.tools.list({ userId });
      return tools.items || [];
    } catch (error) {
      console.error('Error fetching user tools:', error);
      throw new Error('Failed to fetch user tools');
    }
  }

  /**
   * Execute a tool with the given parameters
   */
  static async executeTool(userId, toolName, parameters) {
    try {
      const composioClient = await initializeComposio();
      const result = await composioClient.tools.execute({
        userId,
        tool: toolName,
        parameters
      });
      return result;
    } catch (error) {
      console.error('Error executing tool:', error);
      throw new Error(`Failed to execute tool ${toolName}`);
    }
  }
}

module.exports = { ComposioService };
