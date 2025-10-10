const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');
const { getConnectedAccountsByUserId } = require('../../src/database/connectedAccountService.cjs');
const { getChatMessagesByChatId } = require('../../src/database/chatService.cjs');

class GroqService {
  constructor() {
    this.apiKey = process.env.GROQ_API_KEY || process.env.VITE_GROQ_API_KEY;
    this.apiUrl = 'https://api.groq.com/openai/v1/chat/completions';
    this.systemPrompt = this.loadSystemPrompt();
  }

  /**
   * Load system prompt from file
   */
  loadSystemPrompt() {
    try {
      // Try optimized prompt first (much smaller!)
      const optimizedPath = path.join(__dirname, '../../system_prompt_optimized.md');
      
      if (fs.existsSync(optimizedPath)) {
        const content = fs.readFileSync(optimizedPath, 'utf-8');
        console.log(`✓ Optimized system prompt loaded from: ${optimizedPath}`);
        console.log(`  Size: ${content.length} chars (~${Math.ceil(content.split(/\s+/).length * 1.3)} tokens)`);
        return content;
      }
      
      // Fallback to original (but warn about size)
      const promptPath = path.join(__dirname, '../../system_prompt.md');
      if (fs.existsSync(promptPath)) {
        const content = fs.readFileSync(promptPath, 'utf-8');
        console.warn(`⚠️  Using large original prompt: ${promptPath}`);
        console.warn(`  Size: ${content.length} chars - this may cause issues!`);
        return content;
      }
      
      console.warn('⚠️  No system prompt file found');
    } catch (error) {
      console.error('Error loading system prompt:', error);
    }
    return 'You are a helpful AI assistant for workflow automation.';
  }

  /**
   * Format system prompt with user context
   */
  formatSystemPromptWithContext(userId, chatId, sessionId) {
    return this.systemPrompt
      .replace(/{{USER_ID}}/g, userId)
      .replace(/{{CHAT_ID}}/g, chatId)
      .replace(/{{SESSION_ID}}/g, sessionId);
  }

  /**
   * Check which apps the user has connected
   */
  checkUserAppConnections(userId) {
    try {
      const connectedAccounts = getConnectedAccountsByUserId(userId);
      const connectedAppSlugs = connectedAccounts
        .filter(account => account.status === 'active')
        .map(account => account.toolkit_slug);
      
      console.log(`User ${userId} has connected apps:`, connectedAppSlugs);
      return connectedAppSlugs;
    } catch (error) {
      console.error('Error checking user app connections:', error);
      return [];
    }
  }

  /**
   * Build conversation history from database
   */
  buildConversationHistory(chatId) {
    try {
      const messages = getChatMessagesByChatId(chatId);
      
      // Convert database messages to API format
      return messages.map(msg => ({
        role: msg.type === 'user' ? 'user' : 'assistant',
        content: msg.content
      }));
    } catch (error) {
      console.error('Error building conversation history:', error);
      return [];
    }
  }

  /**
   * Process user request with Groq AI
   * Returns an async generator for streaming responses
   */
  async *processRequest(userId, message, chatId, sessionId, selectedApps = []) {
    console.log('\n🚀 GroqService.processRequest called');
    console.log(`   User ID: ${userId?.substring(0, 30)}...`);
    console.log(`   Chat ID: ${chatId}`);
    console.log(`   Message: "${message.substring(0, 50)}${message.length > 50 ? '...' : ''}"`);
    
    try {
      if (!this.apiKey) {
        console.error('❌ No GROQ API key found!');
        throw new Error('GROQ_API_KEY is not set in environment variables');
      }

      console.log('✅ API key present');
      const systemPrompt = this.formatSystemPromptWithContext(userId, chatId, sessionId);
      
      // Log prompt size for debugging
      const systemPromptSize = systemPrompt.length;
      const systemPromptWords = systemPrompt.split(/\s+/).length;
      const estimatedTokens = Math.ceil(systemPromptWords * 1.3);
      
      console.log(`📏 System prompt: ${systemPromptSize} chars, ~${systemPromptWords} words, ~${estimatedTokens} tokens`);
      
      if (estimatedTokens > 4000) {
        console.warn('⚠️ WARNING: System prompt is very large!');
      }
      
      // Build messages array with history
      const messages = [
        {
          role: 'system',
          content: systemPrompt
        }
      ];

      // Add conversation history if chatId is provided and not 'default'
      let historyTokens = 0;
      if (chatId && chatId !== 'default') {
        const history = this.buildConversationHistory(chatId);
        
        // Limit history to prevent token overflow
        const maxHistoryMessages = 10; // Limit to last 10 messages
        const limitedHistory = history.slice(-maxHistoryMessages);
        
        // Calculate history size
        const historySize = limitedHistory.reduce((sum, msg) => sum + msg.content.length, 0);
        historyTokens = Math.ceil(historySize / 4); // Rough estimate
        
        messages.push(...limitedHistory);
        console.log(`📜 History: ${limitedHistory.length}/${history.length} messages (~${historyTokens} tokens)`);
        
        if (history.length > maxHistoryMessages) {
          console.warn(`⚠️ Truncated history from ${history.length} to ${maxHistoryMessages} messages`);
        }
      }

      // Add current user message
      const messageTokens = Math.ceil(message.split(/\s+/).length * 1.3);
      messages.push({
        role: 'user',
        content: message
      });
      
      const totalEstimatedTokens = estimatedTokens + historyTokens + messageTokens;
      console.log(`📊 Total tokens: ~${totalEstimatedTokens} (system: ${estimatedTokens}, history: ${historyTokens}, msg: ${messageTokens})`);
      
      if (totalEstimatedTokens > 6000) {
        console.warn('⚠️ WARNING: Total tokens > 6000!');
      }
      
      const requestBody = {
        messages,
        model: 'openai/gpt-oss-120b',
        temperature: 0.6, // Recommended for reasoning models (0.5-0.7)
        max_completion_tokens: 8000,
        top_p: 0.95, // Recommended for reasoning models
        stream: true,
        stop: null,
        include_reasoning: true // Enable reasoning in response (default for GPT-OSS)
      };

      console.log('📡 Fetching from Groq API...');
      console.log(`   Model: ${requestBody.model}, Messages: ${messages.length}, Stream: ${requestBody.stream}`);
      
      let response;
      try {
        response = await fetch(this.apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`
          },
          body: JSON.stringify(requestBody)
        });
      } catch (fetchError) {
        console.error('❌ Fetch failed:', fetchError.message);
        throw fetchError;
      }

      console.log(`📥 Groq responded: ${response.status} ${response.statusText}`);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ Groq error ${response.status}:`, errorText.substring(0, 200));
        throw new Error(`Groq API error: ${response.status} ${errorText}`);
      }

      // Stream the response
      const reader = response.body;
      
      if (!reader) {
        console.error('❌ Response body is null!');
        throw new Error('Response body is null');
      }
      
      console.log('✅ Starting to read stream...');
      let buffer = '';
      let fullResponse = '';
      let chunkCount = 0;
      let dataLineCount = 0;
      let yieldCount = 0;
      let lastYieldTime = Date.now();

      try {
        for await (const chunk of reader) {
          chunkCount++;
          const text = chunk.toString();
          
          if (chunkCount === 1) {
            console.log(`📨 First chunk (${chunk.length} bytes):`);
            console.log(`   ${text.substring(0, 150)}...`);
          } else if (chunkCount % 10 === 0) {
            console.log(`📨 Chunk ${chunkCount}...`);
          }
          
          buffer += text;
          
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              dataLineCount++;
              const data = line.slice(6);
              
              if (data === '[DONE]') {
                console.log(`🏁 Stream done: ${chunkCount} chunks, ${yieldCount} yields, ${fullResponse.length} chars`);
                continue;
              }

              try {
                const parsed = JSON.parse(data);
                const delta = parsed.choices?.[0]?.delta;
                const finishReason = parsed.choices?.[0]?.finish_reason;
                
                // Handle different delta formats
                let contentToAdd = null;
                let reasoningToAdd = null;
                
                if (delta?.content) {
                  // Standard content - the actual response
                  contentToAdd = delta.content;
                }
                
                if (delta?.reasoning) {
                  // Reasoning tokens - the model's internal thinking process
                  // These come with a "channel" (analysis, commentary, etc.)
                  reasoningToAdd = {
                    text: delta.reasoning,
                    channel: delta.channel || 'analysis'
                  };
                  
                  if (yieldCount === 0) {
                    console.log(`🧠 Streaming reasoning (channel: ${reasoningToAdd.channel})`);
                  }
                }
                
                // Yield if we have content or reasoning
                if (contentToAdd || reasoningToAdd) {
                  if (contentToAdd) {
                    fullResponse += contentToAdd;
                  }
                  
                  yieldCount++;
                  
                  if (yieldCount === 1) {
                    const preview = contentToAdd || reasoningToAdd?.text || '';
                    console.log(`💬 First yield: "${preview.substring(0, 40)}..."`);
                  } else if (yieldCount % 20 === 0) {
                    console.log(`💬 Yield ${yieldCount} (response: ${fullResponse.length} chars)`);
                  }
                  
                  lastYieldTime = Date.now();
                  
                  // Yield with both response and reasoning
                  const yieldData = {
                    response: fullResponse,
                    success: true
                  };
                  
                  // Include reasoning if present
                  if (reasoningToAdd) {
                    yieldData.reasoning = reasoningToAdd;
                  }
                  
                  yield yieldData;
                } else if (finishReason) {
                  console.log(`⚠️ Finish reason: ${finishReason}`);
                } else if (delta) {
                  // Log unexpected delta formats
                  console.warn(`⚠️ Unknown delta format:`, JSON.stringify(delta).substring(0, 100));
                }
              } catch (parseError) {
                console.error('❌ Parse error:', parseError.message);
                console.error('❌ Data:', data.substring(0, 200));
              }
            }
          }
        }
        
        console.log('✅ Stream iteration complete');
        console.log(`📊 Stats: ${chunkCount} chunks, ${dataLineCount} data lines, ${yieldCount} yields, ${fullResponse.length} chars`);
        
        if (yieldCount === 0) {
          console.error('❌❌❌ CRITICAL: Zero yields!');
          console.error('❌ Groq returned no text content');
          console.error('❌ Possible causes: token limit, rate limit, content filter, or API error');
        }
      } catch (iterError) {
        console.error('❌ Stream iteration error:', iterError.message);
        console.error('❌ Stack:', iterError.stack);
        throw iterError;
      }

      // Ensure we have a response to save
      if (!fullResponse || fullResponse.trim() === '') {
        console.error('⚠️⚠️⚠️ Empty response from Groq!');
        yield {
          response: 'I apologize, but I was unable to generate a response. This may be due to token limits or a rate limit. Please try again.',
          success: false,
          error: 'Empty response from AI'
        };
      }

    } catch (error) {
      console.error('❌❌❌ GroqService error:', error.message);
      console.error('Stack:', error.stack);
      yield {
        response: `Sorry, I encountered an error: ${error.message}`,
        success: false,
        error: error.message
      };
    }
  }
}

// Export singleton instance
const groqService = new GroqService();
module.exports = { groqService, GroqService };

