const express = require('express');
const cors = require('cors');
const path = require('path');

// NOTE: Console override removed - was causing issues
// Using standard console.log/error/warn now

// Load environment variables
require('dotenv').config({ path: '.env.local' });
console.log('Environment variables loaded:');
console.log('ANTHROPIC_API_KEY exists:', !!process.env.ANTHROPIC_API_KEY);
console.log('COMPOSIO_API_KEY exists:', !!process.env.COMPOSIO_API_KEY);
console.log('VITE_ANTHROPIC_API_KEY exists:', !!process.env.VITE_ANTHROPIC_API_KEY);
console.log('VITE_COMPOSIO_API_KEY exists:', !!process.env.VITE_COMPOSIO_API_KEY);

// Test the fallback logic
const testAnthropicKey = process.env.ANTHROPIC_API_KEY || process.env.VITE_ANTHROPIC_API_KEY;
const testComposioKey = process.env.COMPOSIO_API_KEY || process.env.VITE_COMPOSIO_API_KEY;
console.log('Fallback ANTHROPIC_API_KEY exists:', !!testAnthropicKey);
console.log('Fallback COMPOSIO_API_KEY exists:', !!testComposioKey);

// Import database connection
const { connectDB } = require('../src/database/db.cjs');

// Import integrations API
const integrationsRouter = require('../src/api/integrations.cjs');

// Import route modules
const healthRoutes = require('./routes/health.cjs');
const userRoutes = require('./routes/users.cjs');
const adminRoutes = require('./routes/admin.cjs');
const authRoutes = require('./routes/auth.cjs');
const chatRoutes = require('./routes/chats.cjs');
const workflowsRoutes = require('./routes/workflows.cjs');
const activityLogsRoutes = require('./routes/activityLogs.cjs');
const feedbackRoutes = require('./routes/feedback.cjs');
const connectedAccountsRoutes = require('./routes/connectedAccounts.cjs');
const groqRoutes = require('./routes/groq.cjs');

// Import services
const { ngrokService } = require('./services/ngrokService.cjs');

const app = express();
// Force port 3001
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Mount integrations API
app.use('/api/integrations', integrationsRouter);

// Mount route modules
app.use('/', healthRoutes);
app.use('/', userRoutes);
app.use('/', adminRoutes);
app.use('/', authRoutes);
app.use('/', chatRoutes);
app.use('/', workflowsRoutes);
app.use('/', activityLogsRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/connected-accounts', connectedAccountsRoutes);
app.use('/api/groq', groqRoutes);

// Initialize database and start server
async function startServer() {
  try {
    // Initialize Supabase client
    await connectDB();
    
    // Start server
    const server = app.listen(PORT, () => {
      console.log('='.repeat(60));
      console.log(`✅ Server running on port ${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
      console.log(`🔧 Console logging: ENABLED (immediate flush)`);
      console.log('='.repeat(60));
      
      // Start ngrok tunnel for webhook support (don't await in callback)
      console.log('\n🔗 Setting up ngrok tunnel for webhook support...');
      ngrokService.start(PORT)
        .then(ngrokUrl => {
          if (ngrokUrl) {
            console.log('✅ Ngrok tunnel ready!');
            console.log('📡 Webhook URL:', ngrokUrl);
            console.log('🎯 Workflows with triggers will use this URL\n');
          } else {
            console.log('⚠️  Ngrok not available - workflows will be created without webhook triggers');
            console.log('ℹ️  To enable webhooks, install ngrok and set NGROK_AUTH_TOKEN in .env\n');
          }
        })
        .catch(error => {
          console.error('Failed to start ngrok:', error.message);
          console.log('⚠️  Continuing without webhook support\n');
        });
    });
    
    return server;
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Start the server
const serverPromise = startServer();
let server;

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  await ngrokService.stop();
  server = await serverPromise;
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('\nSIGINT received, shutting down gracefully...');
  await ngrokService.stop();
  server = await serverPromise;
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

module.exports = app;
