import React, { useEffect, useState } from 'react';
import { 
  X, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Loader, 
  ChevronDown,
  ChevronRight
} from 'lucide-react';

interface ExecutionStep {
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

interface Execution {
  id: number;
  workflow_id: number;
  status: 'running' | 'completed' | 'failed' | 'cancelled';
  trigger_data: any;
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
  steps: ExecutionStep[];
}

interface ExecutionPanelProps {
  executionId: number | null;
  workflowId: number;
  onClose: () => void;
}

const ExecutionPanel: React.FC<ExecutionPanelProps> = ({ 
  executionId, 
  workflowId,
  onClose 
}) => {
  const [execution, setExecution] = useState<Execution | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedSteps, setExpandedSteps] = useState<Set<number>>(new Set());
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Fetch execution details
  const fetchExecution = async () => {
    if (!executionId) return;
    
    try {
      const response = await fetch(`http://localhost:3001/api/executions/${executionId}`);
      const data = await response.json();
      
      if (data.success) {
        setExecution(data.execution);
        
        // Stop auto-refresh if execution is complete
        if (['completed', 'failed', 'cancelled'].includes(data.execution.status)) {
          setAutoRefresh(false);
        }
      }
    } catch (error) {
      console.error('Error fetching execution:', error);
    }
  };

  // Fetch on mount and when executionId changes
  useEffect(() => {
    if (executionId) {
      setLoading(true);
      fetchExecution().finally(() => setLoading(false));
    }
  }, [executionId]);

  // Auto-refresh while running
  useEffect(() => {
    if (!autoRefresh || !executionId) return;
    
    const interval = setInterval(() => {
      fetchExecution();
    }, 2000); // Refresh every 2 seconds
    
    return () => clearInterval(interval);
  }, [autoRefresh, executionId]);

  const toggleStep = (stepId: number) => {
    const newExpanded = new Set(expandedSteps);
    if (newExpanded.has(stepId)) {
      newExpanded.delete(stepId);
    } else {
      newExpanded.add(stepId);
    }
    setExpandedSteps(newExpanded);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'running':
        return <Loader className="w-5 h-5 text-blue-500 animate-spin" />;
      case 'pending':
        return <Clock className="w-5 h-5 text-gray-400" />;
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'running':
        return 'bg-blue-100 text-blue-800';
      case 'pending':
        return 'bg-gray-100 text-gray-600';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  if (!executionId) {
    return (
      <div className="fixed right-0 top-0 h-full w-96 bg-white shadow-lg border-l border-gray-200 flex items-center justify-center">
        <div className="text-center text-gray-500">
          <Clock className="w-12 h-12 mx-auto mb-3 text-gray-400" />
          <p>No execution selected</p>
          <button
            onClick={onClose}
            className="mt-4 px-4 py-2 text-sm text-gray-600 hover:text-gray-900"
          >
            Close Panel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed right-0 top-0 h-full w-96 bg-white shadow-lg border-l border-gray-200 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Execution Details</h2>
          <p className="text-sm text-gray-500">ID: {executionId}</p>
        </div>
        <button
          onClick={onClose}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <X className="w-5 h-5 text-gray-500" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {loading && !execution ? (
          <div className="flex items-center justify-center py-8">
            <Loader className="w-8 h-8 text-blue-500 animate-spin" />
          </div>
        ) : execution ? (
          <div className="space-y-4">
            {/* Execution Status */}
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Status</span>
                <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(execution.status)}`}>
                  {getStatusIcon(execution.status)}
                  {execution.status.toUpperCase()}
                </span>
              </div>
              <div className="text-xs text-gray-500">
                Started: {new Date(execution.started_at).toLocaleString()}
              </div>
              {execution.completed_at && (
                <div className="text-xs text-gray-500">
                  Completed: {new Date(execution.completed_at).toLocaleString()}
                </div>
              )}
            </div>

            {/* Error Message */}
            {execution.error_message && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-sm font-medium text-red-800 mb-1">Error</p>
                <p className="text-xs text-red-600">{execution.error_message}</p>
              </div>
            )}

            {/* Steps */}
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-gray-700 mb-3">Workflow Steps</h3>
              {execution.steps && execution.steps.length > 0 ? (
                execution.steps.map((step) => (
                  <div
                    key={step.id}
                    className="border border-gray-200 rounded-lg overflow-hidden"
                  >
                    {/* Step Header */}
                    <button
                      onClick={() => toggleStep(step.id)}
                      className="w-full p-3 bg-white hover:bg-gray-50 transition-colors flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        {getStatusIcon(step.status)}
                        <div className="text-left">
                          <p className="text-sm font-medium text-gray-900">
                            {step.step_name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {step.app_name} • {step.action_name}
                          </p>
                        </div>
                      </div>
                      {expandedSteps.has(step.id) ? (
                        <ChevronDown className="w-4 h-4 text-gray-400" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      )}
                    </button>

                    {/* Step Details */}
                    {expandedSteps.has(step.id) && (
                      <div className="p-3 bg-gray-50 border-t border-gray-200 space-y-3">
                        {/* Input Data */}
                        {step.input_data && (
                          <div>
                            <p className="text-xs font-medium text-gray-700 mb-1">Input:</p>
                            <pre className="text-xs bg-white p-2 rounded border border-gray-200 overflow-x-auto">
                              {JSON.stringify(step.input_data, null, 2)}
                            </pre>
                          </div>
                        )}

                        {/* Output Data */}
                        {step.output_data && (
                          <div>
                            <p className="text-xs font-medium text-gray-700 mb-1">Output:</p>
                            <pre className="text-xs bg-white p-2 rounded border border-gray-200 overflow-x-auto">
                              {JSON.stringify(step.output_data, null, 2)}
                            </pre>
                          </div>
                        )}

                        {/* Error Message */}
                        {step.error_message && (
                          <div>
                            <p className="text-xs font-medium text-red-700 mb-1">Error:</p>
                            <p className="text-xs text-red-600 bg-red-50 p-2 rounded">
                              {step.error_message}
                            </p>
                          </div>
                        )}

                        {/* Timing */}
                        <div className="text-xs text-gray-500">
                          {step.started_at && (
                            <div>Started: {new Date(step.started_at).toLocaleString()}</div>
                          )}
                          {step.completed_at && (
                            <div>Completed: {new Date(step.completed_at).toLocaleString()}</div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500 text-center py-4">
                  No steps found
                </p>
              )}
            </div>

            {/* Auto-refresh indicator */}
            {autoRefresh && execution.status === 'running' && (
              <div className="flex items-center justify-center gap-2 text-xs text-gray-500 py-2">
                <Loader className="w-3 h-3 animate-spin" />
                <span>Auto-refreshing...</span>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center text-gray-500 py-8">
            <p>Failed to load execution details</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExecutionPanel;
