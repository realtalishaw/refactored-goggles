import React, { useState } from 'react';
import { 
  Sparkles, 
  ChevronRight, 
  Info,
  CheckCircle,
  XCircle
} from 'lucide-react';
import type { WorkflowVisualizerData } from '../utils/workflowTransformer';

interface WorkflowVisualizerProps {
  data: WorkflowVisualizerData;
  onCreateWorkflow?: (data: WorkflowVisualizerData, inputs: Record<string, any>) => void;
  onDiscard?: () => void;
  error?: string;
  buttonText?: string;
  mode?: 'create' | 'update';
}

const WorkflowVisualizer: React.FC<WorkflowVisualizerProps> = ({ 
  data, 
  onCreateWorkflow,
  onDiscard,
  error,
  buttonText,
  mode = 'create'
}) => {
  const [inputs, setInputs] = useState<Record<string, any>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const defaultButtonText = mode === 'update' ? 'Save Changes' : 'Create Workflow';
  const actionButtonText = buttonText || defaultButtonText;

  const handleInputChange = (path: string, value: any) => {
    setInputs(prev => ({
      ...prev,
      [path]: value
    }));
  };

  const handleCreate = async () => {
    if (onCreateWorkflow) {
      setIsSubmitting(true);
      try {
        await onCreateWorkflow(data, inputs);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const isFormValid = () => {
    return data.missing.every(field => {
      if (!field.required) return true;
      const value = inputs[field.path];
      return value !== undefined && value !== null && value !== '';
    });
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900">{data.title}</h3>
            <p className="text-sm text-gray-600 mt-1 line-clamp-2">{data.description}</p>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Workflow Steps */}
        <div>
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {data.steps.map((step, index) => (
              <React.Fragment key={step.id}>
                {/* Step Card */}
                <div className="flex-shrink-0 bg-gray-50 border border-gray-200 rounded-lg p-3 min-w-[200px]">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-md flex items-center justify-center">
                      <div className="text-2xl">
                        {step.role === 'Trigger' ? '⚡' : '▶️'}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                        {step.role}
                      </div>
                      <p className="text-sm font-semibold text-gray-900 mt-1 truncate">
                        {step.app} • {step.detail}
                      </p>
                    </div>
                  </div>
                </div>
                
                {/* Arrow between steps */}
                {index < data.steps.length - 1 && (
                  <ChevronRight className="flex-shrink-0 w-5 h-5 text-gray-400" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Channel Info */}
        {data.channel && (
          <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
            <span className="text-sm text-gray-600">Target Channel</span>
            <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-600 text-white">
              {data.channel}
            </div>
          </div>
        )}

        {/* Divider */}
        <div className="border-t border-gray-200"></div>

        {/* Missing Info Section */}
        {data.missing.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <Info className="w-4 h-4" />
              <span>Required Information</span>
            </div>
            
            <div className="space-y-3">
              {data.missing.map((field) => (
                <div key={field.path} className="space-y-1">
                  <label 
                    htmlFor={field.path} 
                    className="block text-sm font-medium text-gray-700"
                  >
                    {field.prompt}
                    {field.required && <span className="text-red-500 ml-1">*</span>}
                  </label>
                  <input
                    id={field.path}
                    type={field.type === 'boolean' ? 'checkbox' : 'text'}
                    className={`
                      w-full px-3 py-2 border border-gray-300 rounded-lg 
                      focus:ring-2 focus:ring-purple-500 focus:border-transparent
                      ${field.type === 'boolean' ? 'w-auto' : ''}
                    `}
                    placeholder={field.placeholder}
                    required={field.required}
                    value={inputs[field.path] || ''}
                    onChange={(e) => handleInputChange(
                      field.path, 
                      field.type === 'boolean' ? e.target.checked : e.target.value
                    )}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
            <div className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
              <div>
                <h4 className="font-medium text-red-900">Workflow Creation Failed</h4>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 pt-2">
          <button
            onClick={handleCreate}
            disabled={!isFormValid() || isSubmitting}
            className={`
              flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg 
              font-medium transition-colors
              ${isFormValid() && !isSubmitting
                ? 'bg-purple-600 text-white hover:bg-purple-700'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }
            `}
          >
            <CheckCircle className="w-4 h-4" />
            {isSubmitting ? (mode === 'update' ? 'Saving...' : 'Creating...') : actionButtonText}
          </button>
          
          {onDiscard && (
            <button
              onClick={onDiscard}
              disabled={isSubmitting}
              className="px-4 py-2.5 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
            >
              <XCircle className="w-4 h-4" />
              Discard
            </button>
          )}
        </div>

        {/* Workflow ID (for debugging) */}
        <div className="text-xs text-gray-400 text-center pt-2">
          ID: {data.suggestionId}
        </div>
      </div>
    </div>
  );
};

export default WorkflowVisualizer;


