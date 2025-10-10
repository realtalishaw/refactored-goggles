import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, MessageSquare, Calendar, Mail, Github, Plus, Mic, MicOff, Send } from 'lucide-react';
import AppSelectionModal from '../components/AppSelectionModal';
import PlusDropdown from '../components/PlusDropdown';

const LandingPage = () => {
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

  const examplePrompts = [
    {
      icon: <MessageSquare className="w-5 h-5 text-purple-600" />,
      text: "What's the latest in Slack?",
      color: "bg-gray-100 text-black hover:bg-gray-200"
    },
    {
      icon: <Github className="w-5 h-5 text-black" />,
      text: "Look at Github PRs and update Linear",
      color: "bg-gray-100 text-black hover:bg-gray-200"
    },
    {
      icon: <Mail className="w-5 h-5 text-red-600" />,
      text: "Get urgent items from my Inbox",
      color: "bg-gray-100 text-black hover:bg-gray-200"
    },
    {
      icon: <Calendar className="w-5 h-5 text-blue-600" />,
      text: "Find an empty slot and schedule event",
      color: "bg-gray-100 text-black hover:bg-gray-200"
    },
    {
      icon: <MessageSquare className="w-5 h-5 text-orange-600" />,
      text: "Analyze competitors on Reddit",
      color: "bg-gray-100 text-black hover:bg-gray-200"
    },
    {
      icon: <ArrowRight className="w-5 h-5 text-gray-600" />,
      text: "Discover More Usecases",
      color: "bg-gray-100 text-black hover:bg-gray-200"
    }
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('LandingPage Submit button clicked');
    console.log('Prompt:', prompt.trim());
    console.log('Files:', uploadedFiles.length);
    console.log('Apps:', selectedApps.length);
    
    if (prompt.trim() || uploadedFiles.length > 0 || selectedApps.length > 0) {
      // Save the prompt data for the chat page to pick up
      const data = {
        prompt: prompt.trim(),
        files: uploadedFiles.map(file => ({
          name: file.name,
          size: file.size,
          type: file.type
        })),
        selected_apps: selectedApps
      };
      console.log('LandingPage Saving data to localStorage:', data);
      localStorage.setItem('weave-saved-prompt', JSON.stringify(data));
      
      setPrompt('');
      setUploadedFiles([]);
      setSelectedApps([]);
      
      console.log('LandingPage Navigating to /signin');
      // Navigate to signin and then to chat to see the response
      navigate('/signin');
    } else {
      console.log('LandingPage No content to submit');
    }
  };

  const handleExampleClick = (exampleText: string) => {
    setPrompt(exampleText);
  };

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

  return (
    <div className="min-h-screen bg-[#F8F8F8]">
      {/* Navigation */}
      <nav className="px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center space-x-2">
            {/* Logo - black circle with three lines */}
            <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center">
              <div className="flex space-x-1">
                <div className="w-1 h-2 bg-white rounded-full"></div>
                <div className="w-1 h-3 bg-white rounded-full"></div>
                <div className="w-1 h-4 bg-white rounded-full"></div>
              </div>
            </div>
            <span className="text-xl font-bold text-gray-900">Weave</span>
          </div>
          <div className="flex items-center">
            <button
              onClick={() => navigate('/signin')}
              className="px-4 py-2 text-gray-700 hover:text-gray-900 font-medium transition-colors"
            >
              Sign In
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section - Centered */}
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="text-center max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-12">
            <span className="italic">Do Everything</span>
            <br />
            <span className="font-normal">with 500+ apps in your chat</span>
          </h1>
          
          {/* App Integration Path */}
          <div className="relative mb-12">
            <div className="flex justify-center items-center space-x-8">
              <div className="w-12 h-12 bg-red-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">M</span>
              </div>
              <div className="w-32 h-1 bg-gradient-to-r from-orange-400 to-yellow-400 rounded-full"></div>
              <div className="w-12 h-12 bg-black rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">N</span>
              </div>
            </div>
          </div>

          {/* Chat Input */}
          <div className="bg-white rounded-2xl p-6 max-w-2xl mx-auto mb-8 shadow-lg">
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileUpload}
              className="hidden"
              accept=".pdf,.doc,.docx,.txt,.csv,.xlsx,.png,.jpg,.jpeg,.gif"
            />
            
            {/* Uploaded files display */}
            {uploadedFiles.length > 0 && (
              <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                <div className="flex flex-wrap gap-2">
                  {uploadedFiles.map((file, index) => (
                    <div key={index} className="flex items-center space-x-2 bg-white px-3 py-1 rounded-lg border">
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

            
            <form onSubmit={handleSubmit}>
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
                      disabled={!prompt.trim() && uploadedFiles.length === 0 && selectedApps.length === 0}
                      className="w-8 h-8 bg-gray-600 text-white rounded-full flex items-center justify-center hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>

          {/* Suggested Prompts */}
          <div className="max-w-2xl mx-auto mb-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={() => handleExampleClick("Summarize the last 50 emails I received and identify any urgent items, create a notion dashboard with the summary")}
                className="p-4 bg-white rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all text-left"
              >
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Mail className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900 mb-1">Email Summary</h3>
                    <p className="text-sm text-gray-600">Summarize emails and create dashboard</p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => handleExampleClick("Check my calendar for next week and create a task list in Notion based on my meetings")}
                className="p-4 bg-white rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all text-left"
              >
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900 mb-1">Calendar Tasks</h3>
                    <p className="text-sm text-gray-600">Sync calendar with task management</p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => handleExampleClick("Find all unread messages in Slack and create a summary of important discussions")}
                className="p-4 bg-white rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all text-left"
              >
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center flex-shrink-0">
                    <MessageSquare className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900 mb-1">Slack Summary</h3>
                    <p className="text-sm text-gray-600">Catch up on team discussions</p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => handleExampleClick("Analyze my GitHub activity and create a weekly development report")}
                className="p-4 bg-white rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all text-left"
              >
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-gray-800 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Github className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900 mb-1">GitHub Report</h3>
                    <p className="text-sm text-gray-600">Track development progress</p>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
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

export default LandingPage;

