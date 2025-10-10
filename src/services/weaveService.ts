// import { Composio } from '@composio/core';
// import { workflowProcessor } from './workflowProcessor';
// import type { WorkflowResponse } from './workflowProcessor';

export class WeaveService {
  private composio: any;

  constructor() {
    // Initialize Composio dynamically to avoid ESM issues
    this.initializeComposio();
  }

  private async initializeComposio() {
    try {
      const composioModule = await import('@composio/core');
      const Composio = (composioModule as any).Composio || (composioModule as any).default;
      this.composio = new Composio({
        apiKey: (import.meta as any).env.VITE_COMPOSIO_API_KEY,
      });
    } catch (error) {
      console.error('Error initializing Composio:', error);
    }
  }

  // Connect user to a toolkit (e.g., Gmail, Slack)
  async connectToolkit(userId: string, toolkitName: string) {
    try {
      if (!this.composio) {
        await this.initializeComposio();
      }
      const connection = await this.composio.toolkits.authorize(userId, toolkitName);
      return { 
        success: true, 
        redirectUrl: connection.redirectUrl,
        message: `Visit the URL to authorize ${toolkitName}` 
      };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  // Wait for connection to be established
  async waitForConnection(userId: string, toolkitName: string) {
    try {
      if (!this.composio) {
        await this.initializeComposio();
      }
      const connection = await this.composio.toolkits.authorize(userId, toolkitName);
      await connection.waitForConnection();
      return { success: true, message: `${toolkitName} connected successfully!` };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  // Process user request using Groq AI (via backend API)
  async *processRequest(userId: string, message: string, selectedApps: Array<{id: string, name: string, logo?: string, slug: string}> = [], chatId?: string, sessionId?: string) {
    console.log('='.repeat(60));
    console.log('🚀 WeaveService.processRequest called');
    console.log('   User ID:', userId);
    console.log('   Message:', message.substring(0, 100) + (message.length > 100 ? '...' : ''));
    console.log('   Chat ID:', chatId || 'default');
    console.log('   Session ID:', sessionId || 'default');
    console.log('   Selected Apps:', selectedApps.map(a => a.name).join(', ') || 'none');
    console.log('='.repeat(60));
    
    try {
      const requestBody = {
        userId,
        message,
        chatId: chatId || 'default',
        sessionId: sessionId || 'default',
        selectedApps
      };
      
      console.log('📤 Making fetch request to: /api/groq/chat');
      console.log('📦 Request body:', JSON.stringify(requestBody, null, 2));
      
      // Call backend API for Groq processing
      const response = await fetch('/api/groq/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      console.log('📥 Fetch completed. Response status:', response.status, response.statusText);
      console.log('📥 Response headers:', {
        contentType: response.headers.get('content-type'),
        cacheControl: response.headers.get('cache-control'),
        connection: response.headers.get('connection')
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Backend API error:', response.status, errorText);
        throw new Error(`Backend API error: ${response.status} ${response.statusText}\n${errorText}`);
      }

      // Read the Server-Sent Events stream
      const reader = response.body?.getReader();
      if (!reader) {
        console.error('❌ No response body from server');
        throw new Error('No response body');
      }

      console.log('✅ Got response reader, starting to read SSE stream...');
      const decoder = new TextDecoder();
      let buffer = '';
      let chunkCount = 0;
      let yieldCount = 0;

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          console.log(`🏁 Stream ended. Chunks received: ${chunkCount}, Data yielded: ${yieldCount}`);
          break;
        }

        chunkCount++;
        const decoded = decoder.decode(value, { stream: true });
        console.log(`📨 Received chunk ${chunkCount} (${value.length} bytes, ${decoded.length} chars)`);
        
        buffer += decoded;
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            
            if (data === '[DONE]') {
              console.log('🎯 Received [DONE] signal');
              return;
            }

            try {
              const parsed = JSON.parse(data);
              yieldCount++;
              console.log(`✨ Yielding data ${yieldCount}:`, {
                hasResponse: !!parsed.response,
                responseLength: parsed.response?.length || 0,
                success: parsed.success,
                hasError: !!parsed.error
              });
              yield parsed;
            } catch (parseError) {
              console.error('❌ Error parsing SSE data:', parseError);
              console.error('❌ Problematic data:', data.substring(0, 100));
            }
          }
        }
      }
      
      if (yieldCount === 0) {
        console.error('⚠️ WARNING: No data was yielded from the stream!');
        yield {
          response: 'I apologize, but I was unable to generate a response. The AI service returned no data.',
          error: 'No data received from stream',
          success: false
        };
      }
      
    } catch (error) {
      console.error('❌ Error processing request with Groq:', error);
      console.error('❌ Error stack:', (error as Error).stack);
      yield {
        response: `Sorry, I encountered an error while processing your request: ${(error as Error).message}`,
        error: (error as Error).message,
        success: false
      };
    }
  }

  // Old Weave API implementation (commented out for fallback)
  /*
  async processRequest(userId: string, message: string, selectedApps: Array<{id: string, name: string, logo?: string, slug: string}> = []) {
    try {
      console.log(`Processing: "${message}" for user ${userId}`);
      
      // Call the Weave suggestions API
      const response = await fetch('https://api2.weave.cloud/api/suggestions:generate', {
        method: 'POST',
        headers: {
          'accept': 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user_id: userId,
          user_request: message,
          selected_apps: selectedApps.map(app => app.slug), // Use slug for API
          num_suggestions: 1,
          use_full_catalog: true
        })
      });

      if (!response.ok) {
        throw new Error(`Weave API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log('Weave API response:', data);

      // Check if the response contains failed generation
      if (data.suggestions && data.suggestions.length > 0) {
        const firstSuggestion = data.suggestions[0];
        if (firstSuggestion.title && firstSuggestion.title.includes('Failed Generation')) {
          // Return error response for failed generation
          const errorMessage = `❌ **Workflow Generation Failed**\n\n${firstSuggestion.description}`;
          
          return {
            response: errorMessage,
            toolsUsed: selectedApps.map(app => app.name),
            success: false,
            error: firstSuggestion.description,
            rawResponse: data
          };
        }
      }

      // Process the workflow response
      const workflowData = data as WorkflowResponse;
      const processingResult = await workflowProcessor.processWorkflowResponse(userId, workflowData);

      if (processingResult.needsAppConnection) {
        // Return special response indicating apps need to be connected
        const unconnectedAppsList = processingResult.unconnectedApps.join(', ');
        const message = `🔗 **Workflow Generated Successfully!**\n\nHowever, you need to connect the following apps first: **${unconnectedAppsList}**\n\nPlease connect these apps to use the workflow.`;
        
        return {
          response: message,
          toolsUsed: selectedApps.map(app => app.name),
          success: true,
          needsAppConnection: true,
          unconnectedApps: processingResult.unconnectedApps,
          connectedApps: processingResult.connectedApps,
          workflowData: processingResult.workflowData,
          rawResponse: data
        };
      } else {
        // All apps are connected, show the workflow visualizer
        const message = `✨ **Workflow Generated Successfully!**\n\nYour workflow is ready to be created. Review the details below and fill in any required information.`;
        
        return {
          response: message,
          toolsUsed: selectedApps.map(app => app.name),
          success: true,
          needsAppConnection: false,
          workflowData: processingResult.workflowData,
          rawResponse: data
        };
      }
      
    } catch (error) {
      console.error('Error processing request:', error);
      return {
        response: `Sorry, I encountered an error while processing your request: ${(error as Error).message}`,
        error: (error as Error).message,
        success: false
      };
    }
  }
  */

  // Get available toolkits
  async getAvailableToolkits() {
    try {
      if (!this.composio) {
        await this.initializeComposio();
      }
      const toolkits = await (this.composio as any).toolkits.list();
      return { success: true, toolkits };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
}

// Export singleton instance
export const weaveService = new WeaveService();
