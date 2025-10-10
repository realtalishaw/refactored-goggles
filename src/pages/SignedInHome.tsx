import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { ArrowRight, Mail, Plus, Mic, MicOff, Send, Slack, Github as GithubIcon, Calendar as CalendarIcon, Users, FileText } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import AppSelectionModal from '../components/AppSelectionModal';
import PlusDropdown from '../components/PlusDropdown';
import { useUserSync } from '../hooks/useUserSync';

const SignedInHome = () => {
  const [prompt, setPrompt] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [selectedApps, setSelectedApps] = useState<Array<{id: string, name: string, logo?: string, slug: string}>>([]);
  const [showAppModal, setShowAppModal] = useState(false);
  const [showPlusDropdown, setShowPlusDropdown] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  
  // Auto-sync user with database when they sign in
  useUserSync();
  const { user } = useUser();

  const suggestedAutomations = [
    {
      icon: <Slack className="w-5 h-5 text-purple-600" />,
      title: "What's the latest in Slack?",
      color: "bg-gray-100 text-black hover:bg-gray-200"
    },
    {
      icon: <GithubIcon className="w-5 h-5 text-black" />,
      title: "Look at Github PRs and update Linear",
      color: "bg-gray-100 text-black hover:bg-gray-200"
    },
    {
      icon: <Mail className="w-5 h-5 text-red-600" />,
      title: "Get urgent items from my Inbox",
      color: "bg-gray-100 text-black hover:bg-gray-200"
    },
    {
      icon: <CalendarIcon className="w-5 h-5 text-blue-600" />,
      title: "Find an empty slot and schedule event",
      color: "bg-gray-100 text-black hover:bg-gray-200"
    },
    {
      icon: <Users className="w-5 h-5 text-orange-600" />,
      title: "Analyze competitors on Reddit",
      color: "bg-gray-100 text-black hover:bg-gray-200"
    },
    {
      icon: <ArrowRight className="w-5 h-5 text-gray-600" />,
      title: "Discover More Usecases",
      color: "bg-gray-100 text-black hover:bg-gray-200"
    }
  ];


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
        setPrompt(prev => prev + (prev ? ' ' : '') + transcript);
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
  }, [prompt]);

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

  const removeSelectedApp = (appId: string) => {
    setSelectedApps(prev => prev.filter(app => app.id !== appId));
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  const handlePlusClick = () => {
    setShowPlusDropdown(!showPlusDropdown);
  };

  const handleDropdownUploadFiles = () => {
    triggerFileUpload();
  };

  const handleDropdownSelectApps = () => {
    setShowAppModal(true);
  };


  const handleAppSelection = (apps: Array<{id: string, name: string, logo?: string, slug: string}>) => {
    setSelectedApps(apps);
  };

  // Helper function to get user ID from database
  const getUserId = async (): Promise<string> => {
    if (!user?.id) {
      throw new Error('User not authenticated');
    }

    try {
      // First try to get the user from the database
      const response = await fetch(`http://localhost:3001/api/users/clerk/${user.id}`);
      if (response.ok) {
        const userData = await response.json();
        return userData.clerk_user_id; // Return Clerk ID for API calls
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
        return newUser.clerk_user_id; // Return Clerk ID for API calls
      }
      
      throw new Error('Failed to get or create user');
    } catch (error) {
      console.error('Error getting user ID:', error);
      throw error;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Submit button clicked');
    console.log('Prompt:', prompt.trim());
    console.log('Files:', uploadedFiles.length);
    console.log('Apps:', selectedApps.length);
    
    if (prompt.trim() || uploadedFiles.length > 0 || selectedApps.length > 0) {
      if (!user?.id) {
        console.log('No user ID found');
        alert('Please sign in to start a chat');
        return;
      }

      try {
        // Get the user ID from database first
        const userId = await getUserId();
        console.log('Using user ID for chat creation:', userId);

        // Create a new chat first
        const chatResponse = await fetch(`http://localhost:3001/api/users/${userId}/chats`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            initialMessage: prompt.trim()
          })
        });

        if (!chatResponse.ok) {
          const errorData = await chatResponse.json();
          console.error('Chat creation failed:', errorData);
          throw new Error(errorData.error || 'Failed to create chat');
        }

        const chatData = await chatResponse.json();
        console.log('Created chat:', chatData);

        // Save the prompt data for the chat page to pick up
        const data = {
          prompt: prompt.trim(),
          files: uploadedFiles.map(file => ({
            name: file.name,
            size: file.size,
            type: file.type
          })),
          selected_apps: selectedApps,
          chatId: chatData.id
        };
        console.log('Saving data to localStorage:', data);
        localStorage.setItem('weave-saved-prompt', JSON.stringify(data));
        
        setPrompt('');
        setUploadedFiles([]);
        setSelectedApps([]);
        
        console.log('Navigating to /chat/' + chatData.id);
        // Navigate to the specific chat
        navigate(`/chat/${chatData.id}`);
      } catch (error) {
        console.error('Error creating chat:', error);
        alert(`Failed to create chat: ${error instanceof Error ? error.message : 'Please try again.'}`);
      }
    } else {
      console.log('No content to submit');
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setPrompt(suggestion);
  };

  return (
    <div className="flex h-screen bg-[#F8F8F8]">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden bg-white">
        {/* Main Content Area */}
        <main className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="max-w-4xl w-full">
            {/* Greeting */}
            <div className="text-center mb-8">
              <h1 className="text-3xl font-semibold text-gray-800 mb-4">
                Get something done today, {user?.firstName || 'there'}!
              </h1>
            </div>

            {/* Chat Input */}
            <div className="mb-8">
              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileUpload}
                className="hidden"
                accept=".pdf,.doc,.docx,.txt,.csv,.xlsx,.png,.jpg,.jpeg,.gif"
              />
              
              <form onSubmit={handleSubmit} className="relative max-w-2xl mx-auto">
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

                
                <div className="relative border border-gray-300 rounded-2xl bg-white">
                  
                  {/* Text area that expands upward - with left padding to avoid plus button */}
                  <textarea
                    ref={textareaRef}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Hey Weave, can you..."
                    className="w-full pl-12 pr-4 pt-4 pb-16 text-lg resize-none min-h-[3rem] bg-transparent focus:outline-none border-none overflow-y-auto rounded-2xl"
                    rows={1}
                    style={{ 
                      minHeight: '3rem',
                      maxHeight: '350px'
                    }}
                  />
                  
                  {/* Fixed bottom controls */}
                  <div className="absolute bottom-4 left-4 right-4 flex items-center gap-2">
                    {/* Left side - Plus button */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={handlePlusClick}
                        className="text-gray-600 hover:text-gray-800 flex-shrink-0"
                        title="Add files or apps"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                      
                      {/* Plus Dropdown positioned relative to button */}
                      <PlusDropdown
                        isOpen={showPlusDropdown}
                        onClose={() => setShowPlusDropdown(false)}
                        onUploadFiles={handleDropdownUploadFiles}
                        onSelectApps={handleDropdownSelectApps}
                      />
                    </div>
                    
                    {/* Center - Selected apps with scroll */}
                    <div className="flex items-center gap-1 flex-1 min-w-0 overflow-x-auto scrollbar-hide">
                      {selectedApps.map((app) => (
                        <div key={app.id} className="flex items-center space-x-1 bg-gray-100 px-2 py-1 rounded-lg text-xs flex-shrink-0">
                          <div className="w-3 h-3 rounded flex items-center justify-center">
                            {app.logo ? (
                              <img src={app.logo} alt={app.name} className="w-3 h-3 rounded" />
                            ) : (
                              <span className="text-gray-600 font-bold text-xs">
                                {app.name.charAt(0)}
                              </span>
                            )}
                          </div>
                          <span className="text-gray-700 truncate max-w-16">{app.name}</span>
                          <button
                            type="button"
                            onClick={() => removeSelectedApp(app.id)}
                            className="text-gray-400 hover:text-red-500 ml-1"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    
                    {/* Right side - Mic and Send buttons */}
                    <div className="flex items-center space-x-2 flex-shrink-0">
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
                        disabled={(!prompt.trim() && uploadedFiles.length === 0 && selectedApps.length === 0)}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                          (!prompt.trim() && uploadedFiles.length === 0 && selectedApps.length === 0)
                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                            : 'bg-gray-600 text-white hover:bg-gray-700'
                        }`}
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            </div>

            {/* Suggested Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl mx-auto">
              {suggestedAutomations.map((automation, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestionClick(automation.title)}
                  className={`p-4 rounded-xl text-left transition-all duration-200 hover:shadow-md ${automation.color}`}
                >
                  <div className="flex items-center space-x-3">
                    {automation.icon}
                    <span className="font-medium text-sm">{automation.title}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </main>
      </div>

      {/* App Selection Modal */}
      <AppSelectionModal
        isOpen={showAppModal}
        onClose={() => setShowAppModal(false)}
        onSelectApps={handleAppSelection}
        selectedApps={selectedApps}
      />
    </div>
  );
};

export default SignedInHome;

