// Use dynamic import for Composio SDK
let Composio;
let composio;

// Initialize Composio client dynamically
async function initializeComposio() {
  if (!Composio) {
    const composioModule = await import('@composio/core');
    Composio = composioModule.Composio;
    composio = new Composio({
      apiKey: process.env.COMPOSIO_API_KEY || process.env.VITE_COMPOSIO_API_KEY,
      baseURL: 'https://backend.composio.dev'
    });
  }
  return composio;
}

class TriggerManager {
  /**
   * Subscribe to a trigger for a workflow
   * @param {string} userId - User ID (Clerk ID)
   * @param {string} appName - App/toolkit name (e.g., 'gmail', 'slack')
   * @param {string} triggerName - Trigger name (e.g., 'GMAIL_NEW_EMAIL_RECEIVED')
   * @param {string} webhookUrl - Webhook URL to receive trigger events
   * @param {string} connectedAccountId - Connected account ID for authentication
   * @param {object} config - Additional trigger configuration
   * @returns {Promise<object>} Trigger subscription details
   */
  async subscribe(userId, appName, triggerName, webhookUrl, connectedAccountId, config = {}) {
    try {
      const composioClient = await initializeComposio();
      
      console.log('=== SUBSCRIBING TO TRIGGER ===');
      console.log('User ID:', userId);
      console.log('App Name:', appName);
      console.log('Trigger Name:', triggerName);
      console.log('Webhook URL:', webhookUrl);
      console.log('Connected Account ID:', connectedAccountId);
      console.log('Config:', config);
      
      // Subscribe to trigger using Composio SDK
      const trigger = await composioClient.triggers.subscribe({
        userId: userId,
        connectedAccountId: connectedAccountId,
        triggerName: triggerName,
        config: {
          ...config,
          webhookUrl: webhookUrl
        }
      });
      
      console.log('✅ Trigger subscribed successfully:', trigger);
      console.log('Trigger ID:', trigger.id);
      console.log('==============================');
      
      return {
        id: trigger.id,
        appName: appName,
        triggerName: triggerName,
        webhookUrl: webhookUrl,
        status: 'active'
      };
    } catch (error) {
      console.error('❌ Failed to subscribe to trigger:', error);
      throw new Error(`Failed to subscribe to trigger: ${error.message}`);
    }
  }

  /**
   * Unsubscribe from a trigger
   * @param {string} triggerId - Trigger ID to unsubscribe
   * @returns {Promise<boolean>} Success status
   */
  async unsubscribe(triggerId) {
    try {
      const composioClient = await initializeComposio();
      
      console.log('=== UNSUBSCRIBING FROM TRIGGER ===');
      console.log('Trigger ID:', triggerId);
      
      await composioClient.triggers.unsubscribe(triggerId);
      
      console.log('✅ Trigger unsubscribed successfully');
      console.log('==================================');
      
      return true;
    } catch (error) {
      console.error('❌ Failed to unsubscribe from trigger:', error);
      // Don't throw error - trigger might already be deleted
      return false;
    }
  }

  /**
   * Get trigger details
   * @param {string} triggerId - Trigger ID
   * @returns {Promise<object>} Trigger details
   */
  async getTrigger(triggerId) {
    try {
      const composioClient = await initializeComposio();
      const trigger = await composioClient.triggers.get(triggerId);
      return trigger;
    } catch (error) {
      console.error('Failed to get trigger:', error);
      throw new Error(`Failed to get trigger: ${error.message}`);
    }
  }

  /**
   * List all triggers for a user
   * @param {string} userId - User ID
   * @returns {Promise<array>} List of triggers
   */
  async listTriggers(userId) {
    try {
      const composioClient = await initializeComposio();
      const triggers = await composioClient.triggers.list({ userId });
      return triggers.items || [];
    } catch (error) {
      console.error('Failed to list triggers:', error);
      return [];
    }
  }

  /**
   * Enable a trigger
   * @param {string} triggerId - Trigger ID
   * @returns {Promise<object>} Updated trigger
   */
  async enable(triggerId) {
    try {
      const composioClient = await initializeComposio();
      const trigger = await composioClient.triggers.enable(triggerId);
      console.log('Trigger enabled:', triggerId);
      return trigger;
    } catch (error) {
      console.error('Failed to enable trigger:', error);
      throw new Error(`Failed to enable trigger: ${error.message}`);
    }
  }

  /**
   * Disable a trigger
   * @param {string} triggerId - Trigger ID
   * @returns {Promise<object>} Updated trigger
   */
  async disable(triggerId) {
    try {
      const composioClient = await initializeComposio();
      const trigger = await composioClient.triggers.disable(triggerId);
      console.log('Trigger disabled:', triggerId);
      return trigger;
    } catch (error) {
      console.error('Failed to disable trigger:', error);
      throw new Error(`Failed to disable trigger: ${error.message}`);
    }
  }
}

// Export singleton instance
const triggerManager = new TriggerManager();

module.exports = { triggerManager };
