import React, { useState, useRef, useEffect } from 'react';
import { Send, XCircle, Plus, Mic, MicOff, FileText } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useParams, useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import Sidebar from '../components/Sidebar';
import AppConnectionCard from '../components/AppConnectionCard';
import WorkflowVisualizer from '../components/WorkflowVisualizer';
import MessageFeedback from '../components/MessageFeedback';
import type { ChatMessage } from '../types';
import { useUserSync } from '../hooks/useUserSync';
import { useChatStream } from '../hooks/useChatStream';
import { App } from '../types';
import { transformWorkflowToVisualizerData, WorkflowVisualizerData } from '../utils/workflowTransformer';
import { getWeaveComponent, formatComponentResponse, WeaveComponentResponse } from '../components/WeaveComponents';

// Workflow Input Editor Component
interface WorkflowInputEditorProps {
  visualizerData: WorkflowVisualizerData;
  currentInputs: Record<string, any>;
  onSave: (inputs: Record<string, any>) => void;
  onCancel: () => void;
}

const WorkflowInputEditor: React.FC<WorkflowInputEditorProps> = ({
  visualizerData,
  currentInputs,
  onSave,
  onCancel
}) => {
  const [editInputs, setEditInputs] = useState(currentInputs);

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-blue-900 mb-2">
          Edit Workflow Inputs
        </h3>
        <p className="text-sm text-blue-700">
          Update the information for <span className="font-semibold">"{visualizerData.title}"</span>
        </p>
      </div>
      
      <div className="space-y-3 mb-4">
        {visualizerData.missing.map((field) => (
          <div key={field.path} className="space-y-1">
            <label 
              htmlFor={`edit-${field.path}`} 
              className="block text-sm font-medium text-gray-700"
            >
              {field.prompt}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <input
              id={`edit-${field.path}`}
              type={field.type === 'boolean' ? 'checkbox' : 'text'}
              className={`
                w-full px-3 py-2 border border-gray-300 rounded-lg 
                focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white
                ${field.type === 'boolean' ? 'w-auto' : ''}
              `}
              placeholder={field.placeholder}
              required={field.required}
              value={editInputs[field.path] || ''}
              onChange={(e) => setEditInputs({
                ...editInputs,
                [field.path]: field.type === 'boolean' ? e.target.checked : e.target.value
              })}
            />
          </div>
        ))}
      </div>
      
      <div className="flex gap-3">
        <button
          onClick={() => onSave(editInputs)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          Save Changes
        </button>
        <button
          onClick={onCancel}
          className="border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

const ChatScreen = () => {
  const { user } = useUser();
  const { chatId } = useParams<{ chatId?: string }>();
  const navigate = useNavigate();
  const [inputMessage, setInputMessage] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [hasProcessedSavedPrompt, setHasProcessedSavedPrompt] = useState(false);
  const [connectingApps, setConnectingApps] = useState<Set<string>>(new Set());
  const [availableApps, setAvailableApps] = useState<App[]>([]);
  const [createdWorkflows, setCreatedWorkflows] = useState<Set<string>>(new Set());
  const [workflowIds, setWorkflowIds] = useState<Map<string, string>>(new Map());
  const [workflowErrors, setWorkflowErrors] = useState<Map<string, string>>(new Map());
  const [executionMessages, setExecutionMessages] = useState<Map<string, any>>(new Map());
  const [editingWorkflowId, setEditingWorkflowId] = useState<string | null>(null);
  const [workflowInputs, setWorkflowInputs] = useState<Map<string, Record<string, any>>>(new Map());
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Auto-sync user with database when they access chat
  useUserSync();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Use the streaming chat hook
  const { messages, isLoading, error, sendMessage, createNewChat, loadChat, currentChatId } = useChatStream();

  // Load available apps for connection
  useEffect(() => {
    const loadApps = async () => {
      try {
        const response = await fetch('http://localhost:3001/api/integrations');
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.items) {
            const apps: App[] = data.items.map((integration: any, index: number) => ({
              id: integration.integration_id || integration.slug || `${integration.name}-${index}`,
              name: integration.name,
              logo: integration.logo,
              slug: integration.slug,
              description: integration.description,
              category: integration.category || 'Integration',
              isConnected: false
            }));
            console.log('Loaded available apps:', apps.length);
            setAvailableApps(apps);
          }
        }
      } catch (error) {
        console.error('Error loading apps:', error);
      }
    };

    loadApps();
  }, []);

  // Detect when returning from OAuth callback and refresh
  useEffect(() => {
    const checkForAppConnection = async () => {
      const appJustConnected = sessionStorage.getItem('app-just-connected');
      
      if (appJustConnected && currentChatId) {
        console.log('Detected app connection, refreshing chat data...');
        sessionStorage.removeItem('app-just-connected');
        
        // Reload the chat to get fresh connection status from backend
        // The backend will dynamically check which apps are now connected
        loadChat(currentChatId);
      }
    };

    if (currentChatId) {
      checkForAppConnection();
    }
  }, [currentChatId, loadChat]);

  // Handle app connection
  const handleConnectApp = async (app: App) => {
    console.log('handleConnectApp called with app:', app);
    console.log('user:', user);
    
    if (!user?.id) {
      console.log('No user ID found');
      alert('Please sign in to connect apps');
      return;
    }

    if (app.isConnected) {
      console.log('App already connected');
      alert('This app is already connected');
      return;
    }

    if (!app.slug) {
      console.log('No app slug found');
      alert('Error: This app does not have a valid Composio toolkit slug. Cannot connect.');
      return;
    }

    try {
      console.log('Starting app connection process...');
      console.log('Current chat ID:', currentChatId);
      setConnectingApps(prev => new Set(prev).add(app.id));

      console.log('Making fetch request to:', `http://localhost:3001/api/users/${user.id}/connect-app`);
      console.log('Request body:', {
        toolkit_slug: app.slug,
        toolkit_name: app.name,
        chat_id: currentChatId
      });

      const response = await fetch(`http://localhost:3001/api/users/${user.id}/connect-app`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          toolkit_slug: app.slug,
          toolkit_name: app.name,
          chat_id: currentChatId
        })
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      if (response.ok) {
        const data = await response.json();
        console.log('Response data:', data);
        if (data.redirect_url) {
          console.log('Redirecting to OAuth URL:', data.redirect_url);
          // Redirect to Composio's hosted authentication (same as marketplace)
          window.location.href = data.redirect_url;
        } else {
          console.log('No redirect_url in response');
          alert('No authentication URL received from server');
        }
      } else {
        const errorData = await response.json();
        console.error('Error response:', errorData);
        alert(`Failed to connect app: ${errorData.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error connecting app:', error);
      alert('Failed to connect app. Please try again.');
    } finally {
      setConnectingApps(prev => {
        const newSet = new Set(prev);
        newSet.delete(app.id);
        return newSet;
      });
    }
  };

  const handleTestRun = async (workflowId: string) => {
    if (!user) return;
    
    try {
      // Add loading message to execution messages
      const loadingMessage = {
        id: `execution-loading-${Date.now()}`,
        type: 'execution_progress',
        workflow_id: workflowId,
        status: 'running',
        steps: [],
        timestamp: new Date().toISOString(),
        from: 'assistant'
      };
      
      setExecutionMessages(prev => new Map(prev).set(workflowId, loadingMessage));
      
      // Start execution
      const response = await fetch(
        `http://localhost:3001/api/workflows/${workflowId}/execute`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            clerk_user_id: user.id
          })
        }
      );
      
      const data = await response.json();
      
      if (data.success) {
        // Poll for execution updates
        pollExecutionStatus(data.execution_id, workflowId);
      } else {
        throw new Error(data.error || 'Failed to start workflow execution');
      }
    } catch (error) {
      console.error('Error starting test run:', error);
      
      // Add error message to execution messages
      const errorMessage = {
        id: `execution-error-${Date.now()}`,
        type: 'execution_error',
        workflow_id: workflowId,
        error: (error as Error).message,
        timestamp: new Date().toISOString(),
        from: 'assistant'
      };
      
      setExecutionMessages(prev => new Map(prev).set(workflowId, errorMessage));
    }
  };

  const pollExecutionStatus = async (executionId: number, workflowId: string) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`http://localhost:3001/api/executions/${executionId}`);
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
          const execution = data.execution;
          
          // Update the execution progress message
          setExecutionMessages(prev => {
            const newMap = new Map(prev);
            const currentMessage = newMap.get(workflowId);
            if (currentMessage) {
              newMap.set(workflowId, {
                ...currentMessage,
                status: execution.status,
                steps: execution.steps || []
              });
            }
            return newMap;
          });
          
          // Stop polling if execution is complete
          if (execution.status === 'completed' || execution.status === 'failed') {
            clearInterval(pollInterval);
          }
        } else {
          // API returned error
          throw new Error(data.error || 'Unknown error from API');
        }
      } catch (error) {
        console.error('Error polling execution status:', error);
        clearInterval(pollInterval);
        
        // Update the execution message to show error
        setExecutionMessages(prev => {
          const newMap = new Map(prev);
          const currentMessage = newMap.get(workflowId);
          if (currentMessage) {
            newMap.set(workflowId, {
              ...currentMessage,
              type: 'execution_error',
              error: (error as Error).message,
              status: 'failed'
            });
          }
          return newMap;
        });
      }
    }, 1000); // Poll every second
  };

  // Handle workflow creation
  const handleCreateWorkflow = async (data: WorkflowVisualizerData, inputs: Record<string, any>) => {
    console.log('Creating workflow:', data, inputs);
    
    if (!user?.id) {
      alert('Please sign in to create workflows');
      return;
    }
    
    try {
      // Clear any previous error
      setWorkflowErrors(prev => {
        const newMap = new Map(prev);
        newMap.delete(data.suggestionId);
        return newMap;
      });
      
      // Mark workflow as created
      setCreatedWorkflows(prev => new Set(prev).add(data.suggestionId));
      
      // Find the workflow data from messages
      const workflowMessage = messages.find(m => m.workflowData);
      if (!workflowMessage || !workflowMessage.workflowData) {
        throw new Error('Workflow data not found');
      }
      
      // Call API to create workflow
      const response = await fetch('http://localhost:3001/api/workflows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          clerk_user_id: user.id,
          workflow_data: workflowMessage.workflowData,
          title: data.title,
          description: data.description,
          suggestion_id: data.suggestionId,
          user_inputs: inputs // Pass user-provided inputs
        })
      });
      
      const result = await response.json();
      
      if (result.success) {
        console.log('Workflow created successfully:', result.workflow);
        
        // Store the workflow ID for the Test Run button
        setCreatedWorkflows(prev => {
          const newSet = new Set(prev);
          newSet.add(data.suggestionId);
          return newSet;
        });
        
        // Store the workflow ID mapping
        setWorkflowIds(prev => {
          const newMap = new Map(prev);
          newMap.set(data.suggestionId, result.workflow.id);
          return newMap;
        });
        
        // Store the workflow inputs for editing later
        setWorkflowInputs(prev => {
          const newMap = new Map(prev);
          newMap.set(data.suggestionId, inputs);
          return newMap;
        });
        
        // Clear any previous error
        setWorkflowErrors(prev => {
          const newMap = new Map(prev);
          newMap.delete(data.suggestionId);
          return newMap;
        });
        
        // The workflow visualizer will automatically update to show success state
        // because createdWorkflows state has been updated above
        // No dialog needed - the success state is shown in the visualizer itself
        
      } else {
        throw new Error(result.error || 'Failed to create workflow');
      }
      
    } catch (error) {
      console.error('Error creating workflow:', error);
      
      // Store error message
      setWorkflowErrors(prev => {
        const newMap = new Map(prev);
        newMap.set(data.suggestionId, (error as Error).message);
        return newMap;
      });
      
      // Remove from created set on error
      setCreatedWorkflows(prev => {
        const newSet = new Set(prev);
        newSet.delete(data.suggestionId);
        return newSet;
      });
      
      // Remove from workflow IDs mapping on error
      setWorkflowIds(prev => {
        const newMap = new Map(prev);
        newMap.delete(data.suggestionId);
        return newMap;
      });
    }
  };

  // Handle workflow discard
  const handleDiscardWorkflow = () => {
    if (confirm('Are you sure you want to discard this workflow?')) {
      console.log('Workflow discarded');
      // Optionally reload or clear the message
    }
  };

  // Handle edit workflow inputs
  const handleEditWorkflowInputs = (suggestionId: string, currentInputs: Record<string, any>) => {
    setEditingWorkflowId(suggestionId);
    // Store the current inputs for pre-filling
    setWorkflowInputs(prev => {
      const newMap = new Map(prev);
      newMap.set(suggestionId, currentInputs);
      return newMap;
    });
  };

  // Handle save workflow inputs
  const handleSaveWorkflowInputs = async (suggestionId: string, newInputs: Record<string, any>) => {
    if (!user?.id) {
      alert('Please sign in to update workflows');
      return;
    }

    try {
      const workflowId = workflowIds.get(suggestionId);
      if (!workflowId) {
        throw new Error('Workflow ID not found');
      }

      // Call API to update workflow inputs
      const response = await fetch(`http://localhost:3001/api/workflows/${workflowId}/inputs`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          user_inputs: newInputs
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      if (result.success) {
        console.log('Workflow inputs updated successfully');
        
        // Update stored inputs
        setWorkflowInputs(prev => {
          const newMap = new Map(prev);
          newMap.set(suggestionId, newInputs);
          return newMap;
        });
        
        // Exit edit mode
        setEditingWorkflowId(null);
        
        // Show success message
        alert('Workflow inputs updated successfully!');
      } else {
        throw new Error(result.error || 'Failed to update workflow inputs');
      }
    } catch (error) {
      console.error('Error updating workflow inputs:', error);
      alert(`Failed to update workflow inputs: ${(error as Error).message}`);
    }
  };

  // Handle cancel editing
  const handleCancelEdit = () => {
    setEditingWorkflowId(null);
  };

  // Handle Weave component submission
  const handleWeaveComponentSubmit = async (componentResponse: Omit<WeaveComponentResponse, '_component_response' | 'component_id'>) => {
    console.log('🎯 Component submitted:', componentResponse);
    
    const formattedResponse = formatComponentResponse(
      componentResponse.field,
      componentResponse.value,
      componentResponse.display_value
    );
    
    console.log('📤 Sending formatted response to AI:', formattedResponse);
    
    // Send the component response back to the AI
    await sendMessage(formattedResponse, []);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load specific chat if chatId is provided
  useEffect(() => {
    if (chatId) {
      const chatIdNum = parseInt(chatId);
      if (!isNaN(chatIdNum)) {
        loadChat(chatIdNum);
      }
    } else {
      // If no chatId, create a new chat
      createNewChat();
    }
  }, [chatId, loadChat, createNewChat]);

  // Load saved prompt on mount and handle redirect logic
  useEffect(() => {
    const savedPromptData = localStorage.getItem('weave-saved-prompt');
    console.log('===SAVED PROMPT CHECK===');
    console.log('savedPromptData:', savedPromptData ? 'EXISTS' : 'NONE');
    console.log('currentChatId:', currentChatId);
    console.log('chatId from URL:', chatId);
    console.log('hasProcessedSavedPrompt:', hasProcessedSavedPrompt);
    console.log('Condition met?:', !!(savedPromptData && !hasProcessedSavedPrompt && chatId && currentChatId?.toString() === chatId));
    
    // If no chatId and no saved prompt and we haven't processed a saved prompt yet, redirect to home
    if (!chatId && !savedPromptData && !hasProcessedSavedPrompt) {
      console.log('ChatScreen: No chatId and no saved prompt, redirecting to home');
      navigate('/home');
      return;
    }
    
    // Process saved prompt if:
    // 1. We have saved prompt data
    // 2. We haven't processed it yet
    // 3. We have a chatId in the URL
    // 4. The currentChatId from the hook matches (chat is loaded)
    if (savedPromptData && !hasProcessedSavedPrompt && chatId && currentChatId?.toString() === chatId) {
      console.log('🚀 CONDITION MET! Processing saved prompt...');
      
      try {
        const data = JSON.parse(savedPromptData);
        console.log('ChatScreen: Parsed data:', data);
        const { prompt: savedPrompt, files: savedFiles, chatId: savedChatId } = data;
        
        // Only process if this is the right chat
        if (savedChatId && savedChatId.toString() !== chatId) {
          console.log('ChatScreen: Saved prompt is for different chat, ignoring');
          localStorage.removeItem('weave-saved-prompt');
          setHasProcessedSavedPrompt(true);
          return;
        }
        
        if (savedPrompt || (savedFiles && savedFiles.length > 0) || (data.selected_apps && data.selected_apps.length > 0)) {
          console.log('✅ ChatScreen: Sending message NOW with data:', { savedPrompt, savedFiles, selected_apps: data.selected_apps });
          
          // Mark that we've processed the saved prompt BEFORE sending to avoid double-send
          setHasProcessedSavedPrompt(true);
          
          // Small delay to ensure chat is fully loaded
          setTimeout(() => {
            // Convert saved files to File objects if needed
            const files = savedFiles?.map((file: any) => {
              // If it's already a File object, return it
              if (file instanceof File) return file;
              // Otherwise create a mock File object for display
              return new File([], file.name, { type: file.type });
            }) || [];

            // Send the saved prompt using the streaming hook
            console.log('📤 Calling sendMessage with:', savedPrompt);
            sendMessage(savedPrompt, files, data.selected_apps);
            
            // Clear the saved prompt after loading it
            console.log('ChatScreen: Clearing saved prompt from localStorage');
            localStorage.removeItem('weave-saved-prompt');
          }, 100);
        } else {
          console.log('ChatScreen: No valid content in saved data');
          setHasProcessedSavedPrompt(true);
          localStorage.removeItem('weave-saved-prompt');
        }
      } catch (error) {
        console.log('ChatScreen: Error parsing saved data, trying fallback:', error);
        setHasProcessedSavedPrompt(true);
        // Fallback for old format (just string)
        setTimeout(() => {
          sendMessage(savedPromptData, []);
          localStorage.removeItem('weave-saved-prompt');
        }, 100);
      }
    } else {
      console.log('❌ Condition NOT met. Waiting for chat to load...');
    }
  }, [sendMessage, chatId, navigate, hasProcessedSavedPrompt, currentChatId]);

  // Initialize speech recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInputMessage(prev => prev + (prev ? ' ' : '') + transcript);
      };

      recognitionRef.current.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
      };

      setIsSupported(true);
    }
  }, []);

  // Auto-expanding textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [inputMessage]);

  const startRecording = () => {
    if (recognitionRef.current && !isRecording) {
      setIsRecording(true);
      recognitionRef.current.start();
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current && isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      const newFiles = Array.from(files);
      setUploadedFiles(prev => [...prev, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    // Strict validation to prevent concurrent sends
    if (!inputMessage.trim() && uploadedFiles.length === 0) {
      console.log('No message content to send');
      return;
    }
    
    if (isLoading) {
      console.warn('Already processing a message, ignoring send request');
      return;
    }

    // Store the message and files before clearing
    const messageToSend = inputMessage;
    const filesToSend = uploadedFiles;
    
    // Clear input immediately to prevent double-send
    setInputMessage('');
    setUploadedFiles([]);

    try {
      await sendMessage(messageToSend, filesToSend);
    } catch (error) {
      console.error('Error sending message:', error);
      // Restore the message if it failed
      setInputMessage(messageToSend);
      setUploadedFiles(filesToSend);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };


  return (
    <div className="flex h-screen bg-[#F8F8F8]">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden bg-white">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Error Display */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                <div className="flex items-center">
                  <XCircle className="w-5 h-5 text-red-500 mr-2" />
                  <span className="text-red-700">{error}</span>
                  <button
                    onClick={() => window.location.reload()}
                    className="ml-auto text-red-600 hover:text-red-800 underline"
                  >
                    Retry
                  </button>
                </div>
              </div>
            )}

            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-3xl px-6 py-4 rounded-2xl ${
                    message.type === 'user'
                      ? 'bg-gray-200 text-black'
                      : 'bg-white text-black'
                  }`}
                >
                  {message.type === 'agent' && (
                    <div>
                      {/* Show reasoning if available */}
                      {message.reasoning && message.reasoning.length > 0 && (
                        <details className="mb-4 bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
                          <summary className="px-4 py-2 cursor-pointer hover:bg-gray-100 flex items-center gap-2 text-sm font-medium text-gray-700">
                            <span className="text-lg">🧠</span>
                            <span>View reasoning process ({message.reasoning.length} steps)</span>
                          </summary>
                          <div className="px-4 py-3 bg-white border-t border-gray-200 max-h-64 overflow-y-auto">
                            <div className="space-y-1 text-xs font-mono text-gray-600">
                              {message.reasoning.map((step, idx) => (
                                <div key={idx} className="flex gap-2">
                                  <span className="text-gray-400">{idx + 1}.</span>
                                  <span className={step.channel === 'commentary' ? 'text-blue-600' : ''}>{step.text}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </details>
                      )}
                      
                      <div className="flex items-start space-x-3">
                        <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                          <div className="flex space-x-1">
                            <div className="w-1 h-2 bg-white rounded-full"></div>
                            <div className="w-1 h-3 bg-white rounded-full"></div>
                            <div className="w-1 h-4 bg-white rounded-full"></div>
                          </div>
                        </div>
                        {message.content ? (
                          <div className="text-sm leading-relaxed flex-1">
                            {(() => {
                              // Use contentWithoutComponents if weave components are present
                              const contentToDisplay = message.weaveComponents && message.weaveComponents.length > 0
                                ? message.contentWithoutComponents || message.content
                                : message.content;

                              // Check if the content is JSON
                              try {
                                const parsed = JSON.parse(contentToDisplay);
                                return (
                                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 overflow-x-auto max-h-96">
                                    <div className="flex items-center justify-between mb-2">
                                      <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">JSON Response</span>
                                      <button
                                        onClick={() => {
                                          navigator.clipboard.writeText(contentToDisplay);
                                        }}
                                        className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-200"
                                      >
                                        Copy
                                      </button>
                                    </div>
                                    <pre className="text-xs font-mono whitespace-pre-wrap">
                                      {contentToDisplay}
                                    </pre>
                                  </div>
                                );
                              } catch {
                                // Not JSON, use ReactMarkdown
                                return (
                                  <ReactMarkdown
                                    components={{
                                      p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                                      ul: ({ children }) => <ul className="list-disc list-inside mb-2 space-y-1">{children}</ul>,
                                      ol: ({ children }) => <ol className="list-decimal list-inside mb-2 space-y-1">{children}</ol>,
                                      li: ({ children }) => <li className="ml-2">{children}</li>,
                                      strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                                      em: ({ children }) => <em className="italic">{children}</em>,
                                      code: ({ children }) => <code className="bg-gray-100 px-1 py-0.5 rounded text-xs font-mono">{children}</code>,
                                      pre: ({ children }) => <pre className="bg-gray-100 p-2 rounded text-xs font-mono overflow-x-auto">{children}</pre>,
                                      blockquote: ({ children }) => <blockquote className="border-l-4 border-gray-300 pl-4 italic">{children}</blockquote>,
                                    }}
                                  >
                                    {contentToDisplay}
                                  </ReactMarkdown>
                                );
                              }
                            })()}
                            {message.status === 'running' && message.content && (
                              <span className="inline-block w-2 h-4 bg-gray-600 animate-pulse ml-1"></span>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center space-x-2">
                            <div className="flex space-x-1">
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                            </div>
                            <span className="text-sm text-gray-500">Weave is thinking...</span>
                          </div>
                        )}
                      </div>
                      
                      {/* Render Weave UI Components */}
                      {message.weaveComponents && message.weaveComponents.length > 0 && (
                        <div className="mt-4 w-full">
                          {message.weaveComponents.map((componentConfig: any, idx: number) => {
                            console.log(`🎨 Rendering weave component ${idx}:`, {
                              component: componentConfig.component,
                              id: componentConfig.id,
                              field: componentConfig.field,
                              hasRequiredApps: !!componentConfig.requiredApps,
                              requiredAppsType: typeof componentConfig.requiredApps,
                              requiredAppsLength: Array.isArray(componentConfig.requiredApps) ? componentConfig.requiredApps.length : 'N/A',
                              fullConfig: componentConfig
                            });
                            
                            const Component = getWeaveComponent(componentConfig.component);
                            if (!Component) {
                              console.warn('❌ Unknown weave component:', componentConfig.component);
                              return null;
                            }
                            return (
                              <Component
                                key={`${componentConfig.id}-${idx}`}
                                config={componentConfig}
                                onSubmit={handleWeaveComponentSubmit}
                              />
                            );
                          })}
                        </div>
                      )}
                      
                      {/* Workflow Visualizer */}
                      {message.workflowData && !message.needsAppConnection && (
                        <div className="mt-6">
                          {(() => {
                            const visualizerData = transformWorkflowToVisualizerData(message.workflowData);
                            if (!visualizerData) return null;
                            
                            // Check if workflow has been created
                            const isCreated = message.isCreated || createdWorkflows.has(visualizerData.suggestionId);
                            
                            if (isCreated) {
                              // Check if we're editing this workflow
                              const isEditing = editingWorkflowId === visualizerData.suggestionId;
                              
                              if (isEditing) {
                                // Show compact input-only form when editing
                                return (
                                  <WorkflowInputEditor
                                    visualizerData={visualizerData}
                                    currentInputs={workflowInputs.get(visualizerData.suggestionId) || {}}
                                    onSave={(inputs) => handleSaveWorkflowInputs(visualizerData.suggestionId, inputs)}
                                    onCancel={handleCancelEdit}
                                  />
                                );
                              }
                              
                              // Show success message with Test Run and Edit buttons
                              return (
                                <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-6">
                                  <div className="flex items-start gap-4">
                                    <div className="flex-shrink-0 w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                      </svg>
                                    </div>
                                    <div className="flex-1">
                                      <h3 className="text-lg font-semibold text-green-900 mb-1">
                                        ✨ Workflow Successfully Created!
                                      </h3>
                                      <p className="text-sm text-green-700 mb-3">
                                        Your workflow <span className="font-semibold">"{visualizerData.title}"</span> has been created and is ready to use.
                                      </p>
                                      <div className="flex flex-wrap gap-2 text-xs text-green-600 mb-4">
                                        <div className="bg-white/50 px-3 py-1.5 rounded-full">
                                          {visualizerData.steps.length} steps configured
                                        </div>
                                        <div className="bg-white/50 px-3 py-1.5 rounded-full">
                                          All apps connected
                                        </div>
                                      </div>
                                      <div className="flex gap-3">
                                        <button
                                          onClick={() => {
                                            // Get the workflow ID from the mapping
                                            const workflowId = workflowIds.get(visualizerData.suggestionId);
                                            if (workflowId) {
                                              handleTestRun(workflowId);
                                            }
                                          }}
                                          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                                        >
                                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                          </svg>
                                          Test Run
                                        </button>
                                        {visualizerData.missing.length > 0 && (
                                          <button
                                            onClick={() => {
                                              // Get current inputs from the workflow
                                              const workflowId = workflowIds.get(visualizerData.suggestionId);
                                              // For now, use workflowInputs or empty object
                                              const currentInputs = workflowInputs.get(visualizerData.suggestionId) || {};
                                              handleEditWorkflowInputs(visualizerData.suggestionId, currentInputs);
                                            }}
                                            className="border border-green-600 hover:bg-green-50 text-green-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                                          >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                            </svg>
                                            Edit Missing Info
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            }
                            
                            // Show workflow visualizer
                            return (
                              <WorkflowVisualizer
                                data={visualizerData}
                                onCreateWorkflow={handleCreateWorkflow}
                                onDiscard={handleDiscardWorkflow}
                                error={workflowErrors.get(visualizerData.suggestionId)}
                              />
                            );
                          })()}
                        </div>
                      )}

                      {/* App Connection Cards - Now outside the flex container */}
                      {message.needsAppConnection && message.unconnectedApps && (
                        <div className="mt-6 space-y-4">
                          <div className="text-sm text-gray-600">
                            <p className="font-medium mb-2">Connect the following apps to use this workflow:</p>
                          </div>
                          <div className="space-y-3">
                            {message.unconnectedApps.map((appSlug) => {
                              console.log('Looking for app with slug:', appSlug);
                              console.log('Available apps count:', availableApps.length);
                              const app = availableApps.find(a => a.slug === appSlug);
                              console.log('Found app:', app);
                              if (!app) {
                                console.log('App not found for slug:', appSlug);
                                return null;
                              }
                              
                              return (
                                <AppConnectionCard
                                  key={app.id}
                                  app={app}
                                  isConnecting={connectingApps.has(app.id)}
                                  onConnect={handleConnectApp}
                                  showMessage={true}
                                />
                              );
                            })}
                          </div>
                        </div>
                      )}
                      
                      {/* Message Feedback for AI responses */}
                      {user?.id && currentChatId && (
                        <MessageFeedback 
                          messageId={message.id.toString()}
                          chatId={currentChatId}
                          clerkUserId={user.id}
                        />
                      )}
                    </div>
                  )}
                  {message.type === 'user' && (
                    <div>
                      <p className="text-sm leading-relaxed">{message.content}</p>
                      {message.files && message.files.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {message.files.map((file, fileIndex) => (
                            <div key={fileIndex} className="flex items-center space-x-2 text-xs text-gray-600">
                              <FileText className="w-4 h-4" />
                              <span>{file.name}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {message.selected_apps && message.selected_apps.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {message.selected_apps.map((app, appIndex) => (
                            <div key={appIndex} className="flex items-center space-x-1 bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">
                              <div className="w-3 h-3 bg-blue-500 rounded flex items-center justify-center">
                                {app.logo ? (
                                  <img src={app.logo} alt={app.name} className="w-2 h-2 rounded" />
                                ) : (
                                  <span className="text-white font-bold text-xs">
                                    {app.name.charAt(0)}
                                  </span>
                                )}
                              </div>
                              <span>{app.name}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Execution Messages for Current Workflow */}
                  {(() => {
                    // Check if this message has a workflow and if there's an execution message for it
                    const workflowMessage = message.workflowData;
                    if (workflowMessage) {
                      const visualizerData = transformWorkflowToVisualizerData(workflowMessage);
                      if (visualizerData) {
                        const workflowId = workflowIds.get(visualizerData.suggestionId);
                        const executionMessage = workflowId ? executionMessages.get(workflowId) : null;
                        
                        if (executionMessage) {
                          return (
                            <div className="mt-4">
                              {executionMessage.type === 'execution_progress' && (
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                  <div className="flex items-center gap-3 mb-3">
                                    <div className="flex-shrink-0 w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                                      <svg className="w-4 h-4 text-white animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                      </svg>
                                    </div>
                                    <div>
                                      <h4 className="font-semibold text-blue-900">Workflow Execution</h4>
                                      <p className="text-sm text-blue-700">
                                        Status: <span className="capitalize">{executionMessage.status}</span>
                                      </p>
                                    </div>
                                  </div>
                                  
                                  {executionMessage.steps && executionMessage.steps.length > 0 && (
                                    <div className="space-y-2">
                                      {executionMessage.steps.map((step, index) => (
                                        <div key={index} className="flex items-center gap-3 p-2 bg-white rounded border">
                                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                                            step.status === 'completed' ? 'bg-green-100 text-green-700' :
                                            step.status === 'running' ? 'bg-blue-100 text-blue-700 animate-pulse' :
                                            step.status === 'failed' ? 'bg-red-100 text-red-700' :
                                            'bg-gray-100 text-gray-500'
                                          }`}>
                                            {step.status === 'completed' ? '✓' :
                                             step.status === 'running' ? '⟳' :
                                             step.status === 'failed' ? '✗' :
                                             index + 1}
                                          </div>
                                          <div className="flex-1">
                                            <div className="font-medium text-sm">{step.step_name}</div>
                                            <div className="text-xs text-gray-500">
                                              {step.app_name} • {step.action_name}
                                            </div>
                                            {step.error_message && (
                                              <div className="text-xs text-red-600 mt-1">{step.error_message}</div>
                                            )}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}

                              {executionMessage.type === 'execution_error' && (
                                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                                  <div className="flex items-center gap-3">
                                    <div className="flex-shrink-0 w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
                                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                      </svg>
                                    </div>
                                    <div>
                                      <h4 className="font-semibold text-red-900">Execution Failed</h4>
                                      <p className="text-sm text-red-700">{executionMessage.error}</p>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        }
                      }
                    }
                    return null;
                  })()}

                  {/* Execution Progress Messages */}
                  {message.type === 'execution_progress' && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="flex-shrink-0 w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                          <svg className="w-4 h-4 text-white animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                        </div>
                        <div>
                          <h4 className="font-semibold text-blue-900">Workflow Execution</h4>
                          <p className="text-sm text-blue-700">
                            Status: <span className="capitalize">{message.status}</span>
                          </p>
                        </div>
                      </div>
                      
                      {message.steps && message.steps.length > 0 && (
                        <div className="space-y-2">
                          {message.steps.map((step, index) => (
                            <div key={index} className="flex items-center gap-3 p-2 bg-white rounded border">
                              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                                step.status === 'completed' ? 'bg-green-100 text-green-700' :
                                step.status === 'running' ? 'bg-blue-100 text-blue-700 animate-pulse' :
                                step.status === 'failed' ? 'bg-red-100 text-red-700' :
                                'bg-gray-100 text-gray-500'
                              }`}>
                                {step.status === 'completed' ? '✓' :
                                 step.status === 'running' ? '⟳' :
                                 step.status === 'failed' ? '✗' :
                                 index + 1}
                              </div>
                              <div className="flex-1">
                                <div className="font-medium text-sm">{step.step_name}</div>
                                <div className="text-xs text-gray-500">
                                  {step.app_name} • {step.action_name}
                                </div>
                                {step.error_message && (
                                  <div className="text-xs text-red-600 mt-1">{step.error_message}</div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Execution Error Messages */}
                  {message.type === 'execution_error' && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex-shrink-0 w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </div>
                        <div>
                          <h4 className="font-semibold text-red-900">Execution Failed</h4>
                          <p className="text-sm text-red-700">{message.error}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}


            <div ref={messagesEndRef} />
          </div>
        </div>


        {/* Input */}
        <div className="bg-white border-t border-gray-200 p-6">
          {/* Loading indicator overlay */}
          {isLoading && (
            <div className="max-w-4xl mx-auto mb-3 px-4 py-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                </div>
                <span className="text-sm text-blue-700 font-medium">Processing your message...</span>
              </div>
            </div>
          )}
          
          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileUpload}
            className="hidden"
            accept=".pdf,.doc,.docx,.txt,.csv,.xlsx,.png,.jpg,.jpeg,.gif"
          />
          
          <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto">
            {/* Uploaded files display */}
            {uploadedFiles.length > 0 && (
              <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                <div className="flex flex-wrap gap-2">
                  {uploadedFiles.map((file, index) => (
                    <div key={index} className="flex items-center space-x-2 bg-white px-3 py-1 rounded-lg border">
                      <FileText className="w-4 h-4 text-gray-500" />
                      <span className="text-sm text-gray-700 truncate max-w-32">{file.name}</span>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="text-gray-400 hover:text-red-500"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            <div className="relative">
              <button
                type="button"
                onClick={triggerFileUpload}
                className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-600 hover:text-gray-800"
                title="Upload files"
              >
                <Plus className="w-5 h-5" />
              </button>
              <textarea
                ref={textareaRef}
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={isLoading ? "Processing message..." : "Send a message..."}
                className={`w-full pl-12 pr-20 py-4 text-lg border rounded-2xl focus:outline-none focus:ring-2 resize-none overflow-hidden min-h-[3rem] max-h-32 transition-colors ${
                  isLoading 
                    ? 'border-blue-300 bg-blue-50 text-gray-500 cursor-not-allowed' 
                    : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'
                }`}
                rows={1}
                disabled={isLoading}
              />
              <div className="absolute right-4 top-1/2 transform -translate-y-1/2 flex items-center space-x-2">
                {isSupported && (
                  <button
                    type="button"
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`${isRecording ? 'text-red-600 hover:text-red-700' : 'text-gray-600 hover:text-gray-800'} transition-colors`}
                    title={isRecording ? 'Stop recording' : 'Start voice input'}
                  >
                    {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>
                )}
                <button
                  type="submit"
                  disabled={(!inputMessage.trim() && uploadedFiles.length === 0) || isLoading}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                    isLoading
                      ? 'bg-blue-400 cursor-not-allowed'
                      : 'bg-gray-600 text-white hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed'
                  }`}
                  title={isLoading ? 'Processing message...' : 'Send message'}
                >
                  {isLoading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

    </div>
  );
};

export default ChatScreen;

