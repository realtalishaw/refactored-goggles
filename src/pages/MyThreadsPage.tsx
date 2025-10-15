import React, { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import WorkflowVisualizer from '../components/WorkflowVisualizer';
import WorkflowFeedback from '../components/WorkflowFeedback';
import { transformWorkflowToVisualizerData } from '../utils/workflowTransformer';
import type { WorkflowVisualizerData } from '../utils/workflowTransformer';

// Compact Workflow Input Editor Component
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
import { 
  Search, 
  Filter, 
  Play, 
  Pause, 
  MoreVertical, 
  Edit, 
  Eye, 
  Trash2,
  Plus,
  Calendar,
  Clock,
  Loader,
  AlertCircle,
  XCircle,
  CheckCircle,
  ArrowRight,
  Zap,
  Settings,
  ExternalLink
} from 'lucide-react';

interface WorkflowExecution {
  id: number;
  status: 'running' | 'completed' | 'failed' | 'cancelled';
  started_at: string;
  completed_at: string | null;
}

interface Workflow {
  id: string; // UUID from suggestion_id
  title: string;
  description: string;
  status: 'active' | 'paused' | 'testing' | 'error';
  created_at: string;
  workflow_json: any;
  user_inputs: Record<string, any>; // User-provided input values
  latest_execution: WorkflowExecution | null;
}

const MyThreadsPage = () => {
  const { user } = useUser();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showMenu, setShowMenu] = useState<string | null>(null);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [executingWorkflows, setExecutingWorkflows] = useState<Set<number>>(new Set());
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [showWorkflowVisualizer, setShowWorkflowVisualizer] = useState(false);
  const [editingInputs, setEditingInputs] = useState(false);

  const categories = [
    { value: 'all', label: 'All Workflows' },
    { value: 'active', label: 'Active' },
    { value: 'paused', label: 'Paused' },
    { value: 'testing', label: 'Testing' },
    { value: 'error', label: 'Error' }
  ];

  // Fetch workflows from API
  const fetchWorkflows = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const response = await fetch(
        `http://localhost:3001/api/workflows?clerk_user_id=${user.id}`
      );
      const data = await response.json();
      
      if (data.success) {
        setWorkflows(data.workflows);
      }
    } catch (error) {
      console.error('Error fetching workflows:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkflows();
  }, [user]);

  // Navigate to individual workflow page for test run
  const handleTestRun = (workflowId: string) => {
    navigate(`/workflow/${workflowId}`);
  };

  // Handle workflow selection for detailed view
  const handleWorkflowSelect = (workflow: Workflow) => {
    setSelectedWorkflow(workflow);
    setShowMenu(null); // Close any open menus
    setShowWorkflowVisualizer(false);
    setUpdateError(null);
  };

  // Handle workflow update with new inputs
  const handleUpdateWorkflow = async (data: any, inputs: Record<string, any>) => {
    if (!user?.id || !selectedWorkflow) return;
    
    try {
      setUpdateError(null);
      
      // Merge new inputs with existing workflow data
      const updatedWorkflowData = {
        ...selectedWorkflow.workflow_json,
        user_inputs: {
          ...(selectedWorkflow.workflow_json.user_inputs || {}),
          ...inputs
        }
      };
      
      // Update workflow via API
      const response = await fetch(
        `http://localhost:3001/api/workflows/${selectedWorkflow.id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            workflow_data: updatedWorkflowData,
            user_inputs: inputs
          })
        }
      );
      
      const result = await response.json();
      
      if (result.success) {
        // Update local state
        setWorkflows(prev => prev.map(w => 
          w.id === selectedWorkflow.id 
            ? { ...w, workflow_json: updatedWorkflowData }
            : w
        ));
        
        // Update selected workflow
        setSelectedWorkflow(prev => prev 
          ? { ...prev, workflow_json: updatedWorkflowData }
          : null
        );
        
        // Hide the visualizer after successful update
        setShowWorkflowVisualizer(false);
        setEditingInputs(false);
        
        alert('Workflow updated successfully!');
      } else {
        throw new Error(result.error || 'Failed to update workflow');
      }
    } catch (error) {
      console.error('Error updating workflow:', error);
      setUpdateError((error as Error).message);
    }
  };

  // Handle direct input update (compact editor)
  const handleUpdateInputs = async (inputs: Record<string, any>) => {
    if (!user?.id || !selectedWorkflow) return;
    
    try {
      setUpdateError(null);
      
      // Update workflow inputs via API
      const response = await fetch(
        `http://localhost:3001/api/workflows/${selectedWorkflow.id}/inputs`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            user_inputs: inputs
          })
        }
      );
      
      const result = await response.json();
      
      if (result.success) {
        // Update local state - user_inputs is a separate field, not part of workflow_json
        setWorkflows(prev => prev.map(w => 
          w.id === selectedWorkflow.id 
            ? { ...w, user_inputs: inputs }
            : w
        ));
        
        // Update selected workflow
        setSelectedWorkflow(prev => prev 
          ? { ...prev, user_inputs: inputs }
          : null
        );
        
        // Exit editing mode
        setEditingInputs(false);
        
        alert('Workflow inputs updated successfully!');
      } else {
        throw new Error(result.error || 'Failed to update workflow inputs');
      }
    } catch (error) {
      console.error('Error updating workflow inputs:', error);
      setUpdateError((error as Error).message);
    }
  };

  const updateWorkflowStatus = async (workflowId: string, newStatus: 'testing' | 'active' | 'paused') => {
    if (!user) return;
    
    try {
      const response = await fetch(
        `http://localhost:3001/api/workflows/${workflowId}/status`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            status: newStatus
          })
        }
      );
      
      const data = await response.json();
      
      if (data.success) {
        // Update local state
        setWorkflows(prev => prev.map(w => 
          w.id === workflowId ? { ...w, status: newStatus } : w
        ));
        
        // Update selected workflow if it's the same one
        if (selectedWorkflow?.id === workflowId) {
          setSelectedWorkflow(prev => prev ? { ...prev, status: newStatus } : null);
        }
      } else {
        alert('Failed to update workflow status: ' + data.error);
      }
    } catch (error) {
      console.error('Error updating workflow status:', error);
      alert('Error updating workflow status');
    }
  };

  const deleteWorkflow = async (id: number) => {
    if (!confirm('Are you sure you want to delete this workflow? This will also unsubscribe any triggers.')) {
      return;
    }
    
    try {
      const response = await fetch(
        `http://localhost:3001/api/workflows/${id}`,
        { method: 'DELETE' }
      );
      
      const data = await response.json();
      
      if (data.success) {
        setWorkflows(prev => prev.filter(w => w.id !== id));
        setShowMenu(null);
      } else {
        alert('Failed to delete workflow: ' + data.error);
      }
    } catch (error) {
      console.error('Error deleting workflow:', error);
      alert('Error deleting workflow');
    }
  };

  // Get workflow apps for display
  const getWorkflowApps = (workflow: Workflow) => {
    const nodes = workflow.workflow_json?.full_workflow_json?.workflow?.actions || 
                 workflow.workflow_json?.suggestions?.[0]?.full_workflow_json?.workflow?.actions || 
                 [];
    const apps = [...new Set(nodes.map((n: any) => n.toolkit_slug).filter(Boolean))];
    return apps;
  };

  // Format last run time
  const formatLastRun = (execution: WorkflowExecution | null) => {
    if (!execution) return 'Never';
    
    const now = new Date();
    const runTime = new Date(execution.started_at);
    const diffMs = now.getTime() - runTime.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
    if (diffHours > 0) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    return 'Just now';
  };

  const filteredWorkflows = workflows.filter(workflow => {
    const matchesSearch = workflow.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         workflow.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || workflow.status === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="flex h-screen bg-[#F8F8F8]">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Left Panel - Workflows List */}
        <div className={`${selectedWorkflow ? 'w-1/2' : 'w-full'} border-r border-gray-200 bg-white transition-all duration-300 flex flex-col`}>
          {/* Header */}
          <div className="bg-white border-b border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">My Threads</h1>
                <p className="text-gray-600 mt-1">Manage your saved workflows and automations</p>
              </div>
              <button 
                onClick={() => navigate('/home')}
                className="bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors flex items-center space-x-2"
              >
                <Plus className="w-4 h-4" />
                <span>Create Workflow</span>
              </button>
            </div>
          </div>

          {/* Filters and Search */}
          <div className="bg-white border-b border-gray-200 px-6 py-4">
            <div className="flex items-center space-x-4">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search workflows..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              {/* Category Filter */}
              <div className="relative">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="appearance-none bg-white border border-gray-300 rounded-lg px-4 py-2 pr-8 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                >
                  {categories.map(category => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
                <Filter className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Workflows Grid */}
          <main className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Loader className="w-8 h-8 text-gray-400 animate-spin" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Loading workflows...</h3>
              <p className="text-gray-600">Fetching your saved workflows</p>
            </div>
          ) : filteredWorkflows.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No workflows found</h3>
              <p className="text-gray-600">
                {searchTerm || selectedCategory !== 'all' 
                  ? 'Try adjusting your search or filters'
                  : 'Create your first workflow to get started'
                }
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredWorkflows.map((workflow) => (
                <div 
                  key={workflow.id} 
                  onClick={() => handleWorkflowSelect(workflow)}
                  className={`bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md transition-all cursor-pointer ${
                    selectedWorkflow?.id === workflow.id ? 'border-blue-500 bg-blue-50' : 'hover:border-gray-300'
                  }`}
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 mb-1">{workflow.title}</h3>
                      <p className="text-sm text-gray-600 line-clamp-2">{workflow.description}</p>
                    </div>
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowMenu(showMenu === workflow.id.toString() ? null : workflow.id.toString());
                        }}
                        className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        <MoreVertical className="w-4 h-4 text-gray-400" />
                      </button>
                      
                      {/* Dropdown Menu */}
                      {showMenu === workflow.id.toString() && (
                        <div className="absolute right-0 top-8 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-32">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTestRun(workflow.id);
                            }}
                            disabled={executingWorkflows.has(workflow.id)}
                            className="flex items-center space-x-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-t-lg disabled:opacity-50"
                          >
                            <Play className="w-4 h-4" />
                            <span>{executingWorkflows.has(workflow.id) ? 'Running...' : 'Test Run'}</span>
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteWorkflow(workflow.id);
                            }}
                            className="flex items-center space-x-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-b-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Apps */}
                  <div className="mb-4">
                    <div className="flex flex-wrap gap-2">
                      {getWorkflowApps(workflow).map((app, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-purple-100 text-purple-800"
                        >
                          {app}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Last Run */}
                  <div className="flex items-center space-x-2 mb-4">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">Last run: {formatLastRun(workflow.latest_execution)}</span>
                  </div>

                  {/* Status and Controls */}
                  <div className="flex items-center justify-between">
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          updateWorkflowStatus(workflow.id, 'testing');
                        }}
                        className={`text-xs font-medium px-2 py-1 rounded-full transition-colors ${
                          workflow.status === 'testing' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600 hover:bg-blue-50'
                        }`}
                      >
                        Testing
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          updateWorkflowStatus(workflow.id, 'active');
                        }}
                        className={`text-xs font-medium px-2 py-1 rounded-full transition-colors ${
                          workflow.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600 hover:bg-green-50'
                        }`}
                      >
                        Active
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          updateWorkflowStatus(workflow.id, 'paused');
                        }}
                        className={`text-xs font-medium px-2 py-1 rounded-full transition-colors ${
                          workflow.status === 'paused' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600 hover:bg-yellow-50'
                        }`}
                      >
                        Paused
                      </button>
                    </div>
                    {workflow.status === 'error' && (
                      <AlertCircle className="w-4 h-4 text-red-500" />
                    )}
                  </div>

                  {/* Feedback */}
                  {user?.id && (
                    <WorkflowFeedback 
                      workflowId={workflow.id} 
                      clerkUserId={user.id}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </main>
        </div>

        {/* Right Panel - Workflow Details */}
        {selectedWorkflow && (
          <div className="w-1/2 bg-white border-l border-gray-200 animate-slide-in flex flex-col h-screen">
            {/* Sticky Header */}
            <div className="flex-shrink-0 p-6 border-b border-gray-200 bg-white">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">
                  {selectedWorkflow.title}
                </h2>
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    selectedWorkflow.status === 'active' ? 'bg-green-100 text-green-700' : 
                    selectedWorkflow.status === 'paused' ? 'bg-yellow-100 text-yellow-700' :
                    selectedWorkflow.status === 'testing' ? 'bg-blue-100 text-blue-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {selectedWorkflow.status.toUpperCase()}
                  </span>
                  <button
                    onClick={() => setSelectedWorkflow(null)}
                    className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
            
            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-6 activity-log-scroll">
              {/* Description */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Description</h3>
                <p className="text-gray-600">{selectedWorkflow.description || 'No description provided'}</p>
              </div>

              {/* Status Controls */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Status Controls</h3>
                <div className="flex gap-3">
                  <button
                    onClick={() => updateWorkflowStatus(selectedWorkflow.id, 'testing')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      selectedWorkflow.status === 'testing' 
                        ? 'bg-blue-100 text-blue-700 border-2 border-blue-300' 
                        : 'bg-gray-100 text-gray-600 hover:bg-blue-50'
                    }`}
                  >
                    <Settings className="w-4 h-4" />
                    Testing
                  </button>
                  <button
                    onClick={() => updateWorkflowStatus(selectedWorkflow.id, 'active')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      selectedWorkflow.status === 'active' 
                        ? 'bg-green-100 text-green-700 border-2 border-green-300' 
                        : 'bg-gray-100 text-gray-600 hover:bg-green-50'
                    }`}
                  >
                    <Zap className="w-4 h-4" />
                    Active
                  </button>
                  <button
                    onClick={() => updateWorkflowStatus(selectedWorkflow.id, 'paused')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      selectedWorkflow.status === 'paused' 
                        ? 'bg-yellow-100 text-yellow-700 border-2 border-yellow-300' 
                        : 'bg-gray-100 text-gray-600 hover:bg-yellow-50'
                    }`}
                  >
                    <Pause className="w-4 h-4" />
                    Paused
                  </button>
                </div>
              </div>

              {/* Apps */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Connected Apps</h3>
                <div className="flex flex-wrap gap-2">
                  {getWorkflowApps(selectedWorkflow).map((app, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-3 py-1 rounded-md text-sm font-medium bg-purple-100 text-purple-800"
                    >
                      {app}
                    </span>
                  ))}
                </div>
              </div>

              {/* Workflow Visualizer / Structure */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-semibold text-gray-900">Workflow Details</h3>
                  {(() => {
                    const visualizerData = transformWorkflowToVisualizerData(selectedWorkflow.workflow_json);
                    const hasMissingFields = visualizerData?.missing?.length > 0;
                    
                    return (
                      <button
                        onClick={() => {
                          if (editingInputs) {
                            setEditingInputs(false);
                          } else {
                            setEditingInputs(true);
                          }
                        }}
                        className="flex items-center gap-2 px-3 py-1.5 text-sm bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                        {editingInputs ? 'Hide Editor' : 'Edit Missing Info'}
                      </button>
                    );
                  })()}
                </div>
                
                {editingInputs ? (
                  // Show compact input editor
                  <div>
                    {(() => {
                      const visualizerData = transformWorkflowToVisualizerData(selectedWorkflow.workflow_json);
                      if (!visualizerData) {
                        return (
                          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                            <p className="text-yellow-800">Unable to load workflow editor</p>
                          </div>
                        );
                      }
                      
                      const currentInputs = selectedWorkflow.user_inputs || {};
                      
                      // Debug logging
                      console.log('Selected workflow:', selectedWorkflow);
                      console.log('Current inputs:', currentInputs);
                      console.log('Visualizer data missing fields:', visualizerData.missing);
                      
                      return (
                        <>
                          {updateError && (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                              <div className="flex items-center gap-2">
                                <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                                <div>
                                  <h4 className="font-medium text-red-900">Update Failed</h4>
                                  <p className="text-sm text-red-700 mt-1">{updateError}</p>
                                </div>
                              </div>
                            </div>
                          )}
                          <WorkflowInputEditor
                            visualizerData={visualizerData}
                            currentInputs={currentInputs}
                            onSave={handleUpdateInputs}
                            onCancel={() => setEditingInputs(false)}
                          />
                        </>
                      );
                    })()}
                  </div>
                ) : (
                  // Show compact workflow structure
                  <div className="bg-gray-50 rounded-lg p-4">
                    {(() => {
                      const nodes = selectedWorkflow.workflow_json?.suggestions?.[0]?.full_workflow_json?.workflow || 
                                   selectedWorkflow.workflow_json?.full_workflow_json?.workflow || {};
                      
                      const triggers = nodes.triggers || [];
                      const actions = nodes.actions || [];
                      
                      return (
                        <div className="space-y-4">
                          {triggers.length > 0 && (
                            <div>
                              <h4 className="font-medium text-gray-900 mb-2">Triggers</h4>
                              <div className="space-y-2">
                                {triggers.map((trigger: any, index: number) => (
                                  <div key={index} className="flex items-center gap-3 p-3 bg-white rounded-lg border">
                                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                    <div>
                                      <p className="font-medium text-gray-900">{trigger.composio_trigger_slug}</p>
                                      <p className="text-sm text-gray-600">{trigger.toolkit_slug}</p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {actions.length > 0 && (
                            <div>
                              <h4 className="font-medium text-gray-900 mb-2">Actions</h4>
                              <div className="space-y-2">
                                {actions.map((action: any, index: number) => (
                                  <div key={index} className="flex items-center gap-3 p-3 bg-white rounded-lg border">
                                    <ArrowRight className="w-4 h-4 text-blue-500" />
                                    <div>
                                      <p className="font-medium text-gray-900">{action.action_name}</p>
                                      <p className="text-sm text-gray-600">{action.toolkit_slug}</p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {triggers.length === 0 && actions.length === 0 && (
                            <p className="text-gray-500 text-center py-4">No workflow structure found</p>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>

              {/* Last Run */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Last Execution</h3>
                <div className="bg-gray-50 rounded-lg p-4">
                  {selectedWorkflow.latest_execution ? (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {selectedWorkflow.latest_execution.status === 'completed' && <CheckCircle className="w-5 h-5 text-green-500" />}
                        {selectedWorkflow.latest_execution.status === 'failed' && <XCircle className="w-5 h-5 text-red-500" />}
                        {selectedWorkflow.latest_execution.status === 'running' && <Loader className="w-5 h-5 text-blue-500 animate-spin" />}
                        {selectedWorkflow.latest_execution.status === 'cancelled' && <AlertCircle className="w-5 h-5 text-yellow-500" />}
                        <div>
                          <p className="font-medium text-gray-900 capitalize">{selectedWorkflow.latest_execution.status}</p>
                          <p className="text-sm text-gray-600">
                            {new Date(selectedWorkflow.latest_execution.started_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <button 
                        onClick={() => navigate(`/activity?execution=${selectedWorkflow.latest_execution.id}`)}
                        className="text-blue-600 hover:text-blue-800 text-sm transition-colors"
                        title="View execution details in Activity Logs"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <p className="text-gray-500">No executions yet</p>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Actions</h3>
                <div className="flex gap-3">
                  <button
                    onClick={() => handleTestRun(selectedWorkflow.id)}
                    disabled={executingWorkflows.has(selectedWorkflow.id)}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
                  >
                    <Play className="w-4 h-4" />
                    {executingWorkflows.has(selectedWorkflow.id) ? 'Running...' : 'Test Run'}
                  </button>
                  <button
                    onClick={() => deleteWorkflow(selectedWorkflow.id)}
                    className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyThreadsPage;