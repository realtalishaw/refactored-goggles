import { useState, useCallback } from 'react';
import { useUser } from '@clerk/clerk-react';
import { weaveService } from '../services/weaveService';
import { parseWeaveComponents, stripWeaveComponents } from '../components/WeaveComponents';

export interface ChatMessage {
  id: string;
  type: 'user' | 'agent';
  content: string;
  timestamp: Date;
  status?: 'running' | 'complete' | 'error';
  files?: Array<{
    name: string;
    size: number;
    type: string;
  }>;
  selected_apps?: Array<{
    id: string;
    name: string;
    logo?: string;
    slug: string;
  }>;
  needsAppConnection?: boolean;
  unconnectedApps?: string[];
  connectedApps?: string[];
  workflowData?: any;
  reasoning?: Array<{
    text: string;
    channel: string;
  }>;
}

export interface Chat {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  updated_at: string;
  message_count?: number;
  last_message_at?: string;
}

export interface UseChatStreamReturn {
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  currentChatId: string | null;
  sessionId: string | null;
  sendMessage: (message: string, files?: File[], selectedApps?: Array<{id: string, name: string, logo?: string, slug: string}>) => Promise<void>;
  clearMessages: () => void;
  loadChat: (chatId: string) => Promise<void>;
  createNewChat: () => Promise<void>;
}

export const useChatStream = (): UseChatStreamReturn => {
  const { user } = useUser();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);

  // Helper function to get user ID
  const getUserId = async (): Promise<string> => {
    if (!user?.id) {
      throw new Error('User not authenticated');
    }

    try {
      // First try to get the user from the database
      const response = await fetch(`http://localhost:3001/api/users/clerk/${user.id}`);
      if (response.ok) {
        const userData = await response.json();
        return userData.clerk_user_id; // Use Clerk ID for Composio
      }
      
      // If user doesn't exist, create them
      const createResponse = await fetch('http://localhost:3001/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clerk_user_id: user.id,
          email: user.primaryEmailAddress?.emailAddress,
          first_name: user.firstName,
          last_name: user.lastName
        })
      });
      
      if (createResponse.ok) {
        const newUser = await createResponse.json();
        return newUser.clerk_user_id; // Use Clerk ID for Composio
      }
      
      throw new Error('Failed to get or create user');
    } catch (error) {
      console.error('Error getting user ID:', error);
      throw error;
    }
  };

  const sendMessage = useCallback(async (message: string, files?: File[], selectedApps?: Array<{id: string, name: string, logo?: string, slug: string}>) => {
    // Strict check to prevent concurrent messages
    if (!message.trim() || !user) return;
    
    if (isLoading) {
      console.warn('Message already being processed, ignoring duplicate request');
      return;
    }

    setError(null);
    setIsLoading(true);

    // Create user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: message,
      timestamp: new Date(),
      files: files?.map(file => ({
        name: file.name,
        size: file.size,
        type: file.type
      })) || [],
      selected_apps: selectedApps || []
    };

    // Add user message to chat
    setMessages(prev => [...prev, userMessage]);

    // Create assistant message for streaming
    const assistantMessage: ChatMessage = {
      id: (Date.now() + 1).toString(),
      type: 'agent',
      content: '',
      timestamp: new Date(),
      status: 'running'
    };

    setMessages(prev => [...prev, assistantMessage]);

    try {
      // Get the actual user ID from the database
      const userId = await getUserId();
      console.log('Using user ID for chat:', userId);

      // Save user message to database if we have a current chat
      if (currentChatId) {
        try {
          const userMessageData = {
            type: 'user',
            content: message,
            files: files?.map(file => ({
              name: file.name,
              size: file.size,
              type: file.type
            })) || null,
            selected_apps: selectedApps || null
          };
          
          await fetch(`http://localhost:3001/api/chats/${currentChatId}/messages`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userMessageData)
          });
        } catch (error) {
          console.error('Error saving user message:', error);
        }
      }

      console.log('🎬 Starting Groq generator...');
      
      // Use Groq service with streaming
      const groqGenerator = await weaveService.processRequest(userId, message, selectedApps, currentChatId, 'session_' + Date.now());
      
      console.log('✅ Generator obtained, entering streaming loop...');
      
      // Handle streaming response from Groq
      let finalResult: any = null;
      let chunkCount = 0;
      
      for await (const chunk of groqGenerator) {
        chunkCount++;
        console.log(`📦 useChatStream: Received chunk ${chunkCount}:`, {
          hasResponse: !!chunk.response,
          responseLength: chunk.response?.length || 0,
          success: chunk.success,
          hasError: !!chunk.error,
          hasReasoning: !!chunk.reasoning,
          hasToolCalls: !!chunk.tool_calls,
          hasExecutedTools: !!chunk.executed_tools
        });
        
        finalResult = chunk;
        
        // Update the assistant message with streaming content
        setMessages(prev => {
          const updated = [...prev];
          const lastMessage = updated[updated.length - 1];
          if (lastMessage && lastMessage.type === 'agent') {
            lastMessage.content = chunk.response;
            // Keep status 'running' during stream; mark 'complete' only when finish signal present
            if (chunk.success) {
              lastMessage.status = chunk.finish_reason ? 'complete' : 'running';
            } else {
              lastMessage.status = 'error';
            }
            
            // Add reasoning tokens
            if (chunk.reasoning) {
              if (!lastMessage.reasoning) {
                lastMessage.reasoning = [];
              }
              lastMessage.reasoning.push(chunk.reasoning);
            }
            
            // Add tool calls
            if (chunk.tool_calls) {
              lastMessage.tool_calls = chunk.tool_calls;
            }
            
            // Add executed tools
            if (chunk.executed_tools) {
              lastMessage.executed_tools = chunk.executed_tools;
            }
            
            // Parse Weave UI components from the response
            const weaveComponents = parseWeaveComponents(chunk.response);
            if (weaveComponents.length > 0) {
              lastMessage.weaveComponents = weaveComponents;
              lastMessage.contentWithoutComponents = stripWeaveComponents(chunk.response);
            }
            
            // Add workflow-specific data if present
            if (chunk.needsAppConnection !== undefined) {
              lastMessage.needsAppConnection = chunk.needsAppConnection;
              lastMessage.unconnectedApps = chunk.unconnectedApps;
              lastMessage.connectedApps = chunk.connectedApps;
              lastMessage.workflowData = chunk.workflowData;
            }
          }
          return updated;
        });
      }
      
      console.log(`🏁 Streaming loop completed. Total chunks: ${chunkCount}`);
      console.log('📊 Final result:', finalResult ? {
        hasResponse: !!finalResult.response,
        responseLength: finalResult.response?.length || 0,
        success: finalResult.success
      } : 'NULL');
      
      // Save final agent message to database if we have a current chat
      let agentMessageId = null;
      if (currentChatId && finalResult) {
        try {
          // Ensure we have valid content before saving
          if (!finalResult.response || finalResult.response.trim() === '') {
            console.warn('Skipping save: agent response is empty');
          } else {
            const agentMessageData: any = {
              type: 'agent',
              content: finalResult.response,
              status: finalResult.success ? 'complete' : 'error'
            };
            
            // Include reasoning tokens if present
            if (finalResult.reasoning) {
              agentMessageData.reasoning = Array.isArray(finalResult.reasoning) 
                ? finalResult.reasoning 
                : [finalResult.reasoning];
            }
            
            // Include tool calls if present
            if (finalResult.tool_calls) {
              agentMessageData.tool_calls = finalResult.tool_calls;
            }
            
            // Include executed tools if present
            if (finalResult.executed_tools) {
              agentMessageData.executed_tools = finalResult.executed_tools;
            }
            
            // Include app connection fields if present
            if (finalResult.needsAppConnection !== undefined) {
              agentMessageData.needsAppConnection = finalResult.needsAppConnection;
              agentMessageData.unconnectedApps = finalResult.unconnectedApps;
              agentMessageData.connectedApps = finalResult.connectedApps;
              agentMessageData.workflowData = finalResult.workflowData;
            }
            
            // Include weave components if present
            const weaveComponents = parseWeaveComponents(finalResult.response);
            if (weaveComponents.length > 0) {
              agentMessageData.weaveComponents = weaveComponents;
              agentMessageData.contentWithoutComponents = stripWeaveComponents(finalResult.response);
            }
            
            console.log('Saving agent message with data:', agentMessageData);
            
            const agentResponse = await fetch(`http://localhost:3001/api/chats/${currentChatId}/messages`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(agentMessageData)
            });
            
            if (agentResponse.ok) {
              const savedMessage = await agentResponse.json();
              agentMessageId = savedMessage.id;
              console.log('Agent message saved successfully with ID:', agentMessageId);
            } else {
              const errorData = await agentResponse.json();
              console.error('Failed to save agent message:', errorData);
            }
          }
        } catch (error) {
          console.error('Error saving agent message:', error);
        }
      }

      // Only throw error for actual failures (not workflow generation failures or tool-based responses)
      if (finalResult && !finalResult.success && 
          !finalResult.error?.includes('Workflow generation failed') &&
          !finalResult.executed_tools && 
          !finalResult.tool_calls &&
          !finalResult.response?.includes('I apologize, but I was unable to generate a response')) {
        throw new Error(finalResult.error || 'Failed to process request');
      }

    } catch (error: any) {
      console.error('Chat stream error:', error);
      setError(error.message || 'Failed to send message');
      
      // Update the loading message to show error
      setMessages(prev => {
        const updated = [...prev];
        const lastMessage = updated[updated.length - 1];
        if (lastMessage && lastMessage.type === 'agent') {
          lastMessage.status = 'error';
          lastMessage.content = `Error: ${error.message || 'Failed to send message'}`;
        }
        return updated;
      });
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, currentChatId]);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
    setCurrentChatId(null);
    setSessionId(null);
  }, []);

  const loadChat = useCallback(async (chatId: string) => {
    if (!user) return;
    
    try {
      setError(null);
      setIsLoading(true);
      
      const response = await fetch(`http://localhost:3001/api/chats/${chatId}`);
      
      if (!response.ok) {
        throw new Error(`Failed to load chat: ${response.status}`);
      }
      
      const chatData = await response.json();
      
      console.log('=== CHAT DATA RECEIVED ===');
      console.log('Messages from backend:', chatData.messages);
      
      // Convert database messages to ChatMessage format
      const loadedMessages: ChatMessage[] = chatData.messages.map((msg: any) => {
        console.log('Processing message:', msg.id, {
          hasNeedsAppConnection: msg.needsAppConnection !== undefined,
          needsAppConnection: msg.needsAppConnection,
          hasUnconnectedApps: !!msg.unconnectedApps,
          unconnectedApps: msg.unconnectedApps
        });
        
        const message: ChatMessage = {
          id: msg.id.toString(),
          type: msg.type,
          content: msg.content,
          timestamp: new Date(msg.created_at),
          status: msg.status,
          files: msg.files || []
        };
        
        // Parse Weave UI components if this is an agent message
        if (msg.type === 'agent' && msg.content) {
          const weaveComponents = parseWeaveComponents(msg.content);
          if (weaveComponents.length > 0) {
            message.weaveComponents = weaveComponents;
            message.contentWithoutComponents = stripWeaveComponents(msg.content);
          }
        }
        
        // Add app-related fields if they exist
        if (msg.selected_apps) {
          message.selected_apps = msg.selected_apps;
        }
        if (msg.needsAppConnection !== undefined) {
          message.needsAppConnection = msg.needsAppConnection;
        }
        if (msg.unconnectedApps) {
          message.unconnectedApps = msg.unconnectedApps;
        }
        if (msg.connectedApps) {
          message.connectedApps = msg.connectedApps;
        }
        if (msg.workflowData) {
          message.workflowData = msg.workflowData;
        }
        
        console.log('Processed message:', message.id, {
          needsAppConnection: message.needsAppConnection,
          unconnectedApps: message.unconnectedApps
        });
        
        return message;
      });
      
      console.log('=== FINAL LOADED MESSAGES ===');
      console.log('Loaded messages:', loadedMessages);
      
      setMessages(loadedMessages);
      setCurrentChatId(chatId);
    } catch (error: any) {
      console.error('Error loading chat:', error);
      setError(error.message || 'Failed to load chat');
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  const createNewChat = useCallback(async () => {
    setMessages([]);
    setError(null);
    setSessionId(null);

    if (!user) return;
    try {
      const clerkUserId = await getUserId();
      const response = await fetch(`http://localhost:3001/api/users/${clerkUserId}/chats`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'New Chat' })
      });
      if (!response.ok) {
        throw new Error(`Failed to create chat: ${response.status}`);
      }
      const chat: Chat = await response.json();
      setCurrentChatId(chat.id);
    } catch (error) {
      console.error('Error creating new chat:', error);
    }
  }, [user]);

  return {
    messages,
    isLoading,
    error,
    currentChatId,
    sessionId,
    sendMessage,
    clearMessages,
    loadChat,
    createNewChat,
  };
};
