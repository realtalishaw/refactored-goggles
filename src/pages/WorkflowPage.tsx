import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import Sidebar from '../components/Sidebar';
import { 
  ArrowLeft,
  Play,
  Loader,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { transformWorkflowToVisualizerData } from '../utils/workflowTransformer';

interface WorkflowExecution {
  id: number;
  status: 'running' | 'completed' | 'failed' | 'cancelled';
  started_at: string;
  completed_at: string | null;
}

interface WorkflowExecutionStep {
  id: number;
  step_index: number;
  step_name: string;
  app_name: string;
  action_name: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  input_data: any;
  output_data: any;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
}

interface WorkflowStep {
  id: string;
  role: string;
  app: string;
  icon: string;
  detail: string;
}

interface Workflow {
  id: string; // UUID from suggestion_id
  title: string;
  description: string;
  status: 'active' | 'paused' | 'testing' | 'error';
  created_at: string;
  workflow_json: any;
  latest_execution: WorkflowExecution | null;
}

const WorkflowPage = () => {
  const { workflowId } = useParams<{ workflowId: string }>();
  const navigate = useNavigate();
  const { user } = useUser();
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [loading, setLoading] = useState(true);
  const [executing, setExecuting] = useState(false);
  const [currentExecution, setCurrentExecution] = useState<WorkflowExecution | null>(null);
  const [executionSteps, setExecutionSteps] = useState<WorkflowExecutionStep[]>([]);
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(-1);

  // Fetch workflow details
  const fetchWorkflow = async () => {
    if (!workflowId || !user) return;
    
    try {
      const response = await fetch(`http://localhost:3001/api/workflows/${workflowId}`);
      const data = await response.json();
      
      if (data.success) {
        setWorkflow(data.workflow);
        
        // Extract workflow steps for display
        const visualizerData = transformWorkflowToVisualizerData(data.workflow.workflow_json);
        if (visualizerData) {
          setWorkflowSteps(visualizerData.steps);
        }
        
        // If there's a latest execution, set it as current execution
        if (data.workflow.latest_execution) {
          setCurrentExecution(data.workflow.latest_execution);
          // Fetch execution steps if available
          if (data.workflow.latest_execution.id) {
            fetchExecutionSteps(data.workflow.latest_execution.id);
          }
        }
      } else {
        alert('Failed to fetch workflow: ' + data.error);
        navigate('/threads');
      }
    } catch (error) {
      console.error('Error fetching workflow:', error);
      alert('Error fetching workflow');
      navigate('/threads');
    } finally {
      setLoading(false);
    }
  };

  // Start workflow execution
  const handleExecute = async () => {
    if (!workflowId || !user) return;
    
    // Clear any existing execution data and start fresh
    setExecuting(true);
    setCurrentStepIndex(-1);
    setExecutionSteps([]);
    setCurrentExecution(null);
    
    try {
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
        console.log('✅ Workflow execution started, execution ID:', data.execution_id);
        // Start polling for execution updates
        pollExecutionStatus(data.execution_id);
      } else {
        console.error('❌ Failed to start workflow execution:', data.error);
        alert('Failed to start workflow execution: ' + data.error);
        setExecuting(false);
      }
    } catch (error) {
      console.error('Error starting workflow execution:', error);
      alert('Error starting workflow execution');
      setExecuting(false);
    }
  };

  // Fetch execution steps
  const fetchExecutionSteps = async (executionId: number) => {
    try {
      const response = await fetch(`http://localhost:3001/api/executions/${executionId}`);
      const data = await response.json();
      
      if (data.success) {
        setExecutionSteps(data.execution.steps || []);
      }
    } catch (error) {
      console.error('Error fetching execution steps:', error);
    }
  };

  // Poll execution status
  const pollExecutionStatus = async (executionId: number) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`http://localhost:3001/api/executions/${executionId}`);
        const data = await response.json();
        
        if (data.success) {
          const execution = data.execution;
          console.log('📊 Polling update - Execution status:', execution.status);
          console.log('📊 Execution steps:', execution.steps?.map(s => ({ index: s.step_index, status: s.status, name: s.step_name })));
          
          setCurrentExecution(execution);
          setExecutionSteps(execution.steps || []);
          
          // Track current step index
          const runningStepIndex = execution.steps?.findIndex((step: WorkflowExecutionStep) => step.status === 'running');
          if (runningStepIndex !== undefined && runningStepIndex >= 0) {
            console.log('🔄 Current running step index:', runningStepIndex);
            setCurrentStepIndex(runningStepIndex);
          } else if (execution.status === 'running') {
            // If execution is running but no step is marked as running, find the first pending step
            const pendingStepIndex = execution.steps?.findIndex((step: WorkflowExecutionStep) => step.status === 'pending');
            if (pendingStepIndex !== undefined && pendingStepIndex >= 0) {
              console.log('⏳ Found pending step index:', pendingStepIndex);
              setCurrentStepIndex(pendingStepIndex);
            }
          }
          
          // Stop polling if execution is complete
          if (execution.status === 'completed' || execution.status === 'failed') {
            console.log('✅ Execution finished with status:', execution.status);
            clearInterval(pollInterval);
            setExecuting(false);
            setCurrentStepIndex(-1);
          }
        }
      } catch (error) {
        console.error('Error polling execution status:', error);
        clearInterval(pollInterval);
        setExecuting(false);
      }
    }, 1000); // Poll every second
  };

  useEffect(() => {
    fetchWorkflow();
  }, [workflowId, user]);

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

  // Get step status icon
  const getStepStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'running':
        return <Loader className="w-5 h-5 text-blue-500 animate-spin" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'skipped':
        return <Clock className="w-5 h-5 text-gray-400" />;
      case 'pending':
        return <Clock className="w-5 h-5 text-gray-400" />;
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen bg-[#F8F8F8]">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Loader className="w-8 h-8 text-gray-400 animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading workflow...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!workflow) {
    return (
      <div className="flex h-screen bg-[#F8F8F8]">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <AlertCircle className="w-8 h-8 text-red-400 mx-auto mb-4" />
            <p className="text-gray-600">Workflow not found</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#F8F8F8]">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden bg-white">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/threads')}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{workflow.title}</h1>
                <p className="text-gray-600 mt-1">{workflow.description}</p>
              </div>
            </div>
            <button
              onClick={handleExecute}
              disabled={executing}
              className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
            >
              {executing ? (
                <Loader className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>{executing ? 'Running...' : 'Test Run'}</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Workflow Info */}
            <div className="bg-white border border-gray-200 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Workflow Details</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Status</h3>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                    workflow.status === 'active' ? 'bg-green-100 text-green-700' : 
                    workflow.status === 'paused' ? 'bg-yellow-100 text-yellow-700' :
                    workflow.status === 'testing' ? 'bg-blue-100 text-blue-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {workflow.status.charAt(0).toUpperCase() + workflow.status.slice(1)}
                  </span>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Last Run</h3>
                  <p className="text-sm text-gray-600">{formatLastRun(workflow.latest_execution)}</p>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Apps Used</h3>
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
                
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Created</h3>
                  <p className="text-sm text-gray-600">
                    {new Date(workflow.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Execution Status */}
            {(currentExecution || executionSteps.length > 0) && (
              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900">Execution Progress</h2>
                  {currentExecution && (
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                      currentExecution.status === 'completed' ? 'bg-green-100 text-green-700' :
                      currentExecution.status === 'running' ? 'bg-blue-100 text-blue-700' :
                      currentExecution.status === 'failed' ? 'bg-red-100 text-red-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {currentExecution.status === 'completed' ? 'Success' : 
                       currentExecution.status === 'running' ? 'Running' :
                       currentExecution.status === 'failed' ? 'Failed' :
                       currentExecution.status.charAt(0).toUpperCase() + currentExecution.status.slice(1)}
                    </span>
                  )}
                </div>

                {/* Show execution error if failed */}
                {currentExecution?.status === 'failed' && currentExecution?.error_message && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                    <div className="flex items-center gap-3">
                      <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                      <div>
                        <h4 className="font-medium text-red-900">Execution Failed</h4>
                        <p className="text-sm text-red-700 mt-1">{currentExecution.error_message}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Show workflow steps with real-time status */}
                {workflowSteps.length > 0 ? (
                  <div className="space-y-3">
                    {workflowSteps.map((step, index) => {
                      // Find corresponding execution step
                      const executionStep = executionSteps.find(es => es.step_index === index);
                      const stepStatus = executionStep?.status || (executing && index === currentStepIndex ? 'running' : 'pending');
                      const isCurrentStep = executing && index === currentStepIndex;
                      const isHighlighted = isCurrentStep || (executing && index <= currentStepIndex);
                      
                      return (
                        <div 
                          key={step.id} 
                          className={`flex items-center space-x-4 p-4 rounded-lg transition-all duration-300 ${
                            isHighlighted ? 'bg-blue-50 border border-blue-200' : 'bg-gray-50'
                          } ${isCurrentStep ? 'ring-2 ring-blue-300' : ''}`}
                        >
                          <div className="flex-shrink-0">
                            {getStepStatusIcon(stepStatus)}
                          </div>
                          <div className="flex-1">
                            <h3 className="font-medium text-gray-900">{step.detail}</h3>
                            <p className="text-sm text-gray-600">
                              {step.app} • {step.role}
                            </p>
                            {executionStep?.error_message && (
                              <p className="text-sm text-red-600 mt-1">{executionStep.error_message}</p>
                            )}
                            {isCurrentStep && executing && (
                              <p className="text-sm text-blue-600 mt-1">Executing...</p>
                            )}
                          </div>
                          <div className="flex-shrink-0 text-right">
                            <p className="text-xs text-gray-500">
                              {executionStep?.started_at ? new Date(executionStep.started_at).toLocaleTimeString() : '-'}
                            </p>
                            {executionStep?.completed_at && executionStep?.started_at && (
                              <p className="text-xs text-gray-500">
                                {Math.round((new Date(executionStep.completed_at).getTime() - new Date(executionStep.started_at).getTime()) / 1000)}s
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Clock className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-600">No workflow steps found</p>
                  </div>
                )}
              </div>
            )}

            {/* Execution History */}
            {!currentExecution && !executing && (
              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Execution History</h2>
                <div className="text-center py-8">
                  <RefreshCw className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-600">No executions yet</p>
                  <p className="text-sm text-gray-500">Click "Test Run" to execute this workflow</p>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default WorkflowPage;
