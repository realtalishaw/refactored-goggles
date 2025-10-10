const ngrok = require('@ngrok/ngrok');

class NgrokService {
  constructor() {
    this.url = null;
    this.listener = null;
    this.isRunning = false;
  }

  /**
   * Start ngrok tunnel
   */
  async start(port = 3001) {
    if (this.isRunning) {
      console.log('Ngrok already running at:', this.url);
      return this.url;
    }

    try {
      console.log('Starting ngrok tunnel...');
      
      const authtoken = process.env.NGROK_AUTH_TOKEN;
      
      if (authtoken) {
        console.log('Using ngrok auth token from environment');
        
        // First try to disconnect any existing sessions
        try {
          await ngrok.disconnect();
        } catch (disconnectError) {
          // Ignore disconnect errors
        }
        
        // Create listener with auth token - use basic configuration
        this.listener = await ngrok.forward({
          addr: port,
          authtoken: authtoken,
          proto: 'http'
        });
      } else {
        console.log('No ngrok auth token found, using free tunnel');
        // Create listener without auth token (free tier)
        this.listener = await ngrok.forward({ 
          addr: port,
          proto: 'http'
        });
      }
      
      this.url = this.listener.url();
      this.isRunning = true;
      
      console.log('✅ Ngrok tunnel started successfully!');
      console.log('📡 Public URL:', this.url);
      console.log('🔗 Forwarding to: http://localhost:' + port);
      
      return this.url;
    } catch (error) {
      console.error('❌ Failed to start ngrok:', error.message);
      console.log('');
      console.log('⚠️  NGROK SETUP FAILED');
      console.log('For webhook testing, you can:');
      console.log('1. Stop any existing ngrok tunnels');
      console.log('2. Install ngrok: npm install @ngrok/ngrok');
      console.log('3. Get auth token from https://dashboard.ngrok.com/get-started/your-authtoken');
      console.log('4. Set NGROK_AUTH_TOKEN in your .env file');
      console.log('5. Or use webhook.site manually for testing');
      console.log('');
      
      this.isRunning = false;
      this.url = null;
      // Don't re-throw, just return null
      return null;
    }
  }

  /**
   * Stop ngrok tunnel
   */
  async stop() {
    if (!this.isRunning) {
      return;
    }

    try {
      if (this.listener) {
        await this.listener.close();
      }
      this.url = null;
      this.isRunning = false;
      console.log('Ngrok tunnel stopped');
    } catch (error) {
      console.error('Error stopping ngrok:', error);
    }
  }

  /**
   * Get current public URL
   */
  getUrl() {
    return this.url;
  }

  /**
   * Check if ngrok is running
   */
  isActive() {
    return this.isRunning;
  }

  /**
   * Get webhook URL for a specific path
   */
  getWebhookUrl(path) {
    if (!this.url) {
      return null;
    }
    // Remove leading slash if present
    const cleanPath = path.startsWith('/') ? path.substring(1) : path;
    return `${this.url}/${cleanPath}`;
  }
}

// Export singleton instance
const ngrokService = new NgrokService();

module.exports = { ngrokService };
