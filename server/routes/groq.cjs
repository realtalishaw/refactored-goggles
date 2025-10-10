const express = require('express');
const router = express.Router();
const { groqService } = require('../services/groqService.cjs');

/**
 * POST /api/groq/chat
 * Stream chat responses from Groq AI
 */
router.post('/chat', async (req, res) => {
  // Simplified logging - just use console.log
  console.log('\n' + '='.repeat(60));
  console.log('📨 GROQ ROUTE: /api/groq/chat POST request received');
  console.log('   Timestamp:', new Date().toISOString());
  console.log('='.repeat(60));
  
  try {
    const { userId, message, chatId, sessionId, selectedApps } = req.body;
    
    console.log('📦 Request body received:', {
      userId: userId?.substring(0, 20) + '...',
      message: message?.substring(0, 50) + '...',
      chatId,
      sessionId: sessionId?.substring(0, 20) + '...',
      selectedAppsCount: selectedApps?.length || 0
    });

    if (!userId || !message) {
      console.error('❌ Missing required fields:', { hasUserId: !!userId, hasMessage: !!message });
      return res.status(400).json({ error: 'userId and message are required' });
    }

    // Set up Server-Sent Events (SSE) for streaming
    console.log('🔧 Setting SSE headers...');
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    console.log('🎬 Creating Groq generator...');
    
    // Stream the response from Groq
    console.log('📡 Calling groqService.processRequest...');
    
    const generator = groqService.processRequest(
      userId, 
      message, 
      chatId || 'default', 
      sessionId || 'default', 
      selectedApps || []
    );

    console.log('✅ Generator created, starting iteration...');
    
    let chunkCount = 0;
    let totalResponseLength = 0;
    
    try {
      for await (const chunk of generator) {
        chunkCount++;
        totalResponseLength = chunk.response?.length || 0;
        
        if (chunkCount === 1 || chunkCount % 5 === 0) {
          console.log(`📤 Chunk ${chunkCount}:`, {
            hasResponse: !!chunk.response,
            responseLength: totalResponseLength,
            success: chunk.success,
            preview: chunk.response?.substring(0, 30) + '...'
          });
        }
        
        // Send each chunk as a Server-Sent Event
        const data = JSON.stringify(chunk);
        res.write(`data: ${data}\n\n`);
        
        // Flush immediately
        if (res.flush) res.flush();
      }
    } catch (genError) {
      console.error('❌ Error in generator iteration:', genError.message);
      console.error('❌ Stack:', genError.stack);
      throw genError;
    }

    console.log(`✅ Stream completed. Total chunks: ${chunkCount}, Final length: ${totalResponseLength}`);
    
    if (chunkCount === 0) {
      console.error('⚠️⚠️⚠️ CRITICAL: Generator yielded ZERO chunks!');
    }

    // End the stream
    res.write('data: [DONE]\n\n');
    res.end();
    console.log('✅ Response ended\n' + '='.repeat(60));

  } catch (error) {
    console.error('❌❌❌ GROQ ROUTE ERROR:', error.message);
    console.error('❌ Stack:', error.stack);
    
    // If headers haven't been sent yet, send error response
    if (!res.headersSent) {
      return res.status(500).json({ error: error.message });
    } else {
      // If streaming has started, send error as SSE
      res.write(`data: ${JSON.stringify({ 
        success: false,
        response: `Error: ${error.message}`,
        error: error.message 
      })}\n\n`);
      res.end();
    }
  }
});

// Add a test endpoint to verify the route is working
router.get('/test', (req, res) => {
  console.log('🧪 TEST ENDPOINT HIT');
  res.json({ success: true, message: 'Groq route is working!', timestamp: new Date().toISOString() });
});

module.exports = router;

