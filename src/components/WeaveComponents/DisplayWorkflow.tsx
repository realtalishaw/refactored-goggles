import React, { useState } from 'react';
import type { WeaveComponentProps, DisplayWorkflowComponent } from './types';
import { Sparkles, ChevronRight, Clock, Zap, Play, CheckCircle2, XCircle } from 'lucide-react';

/**
 * Workflow Display component for showing workflow steps and details
 * Can be used to preview workflows before creation or show existing workflows
 */
const DisplayWorkflow: React.FC<WeaveComponentProps<DisplayWorkflowComponent>> = ({ config, onSubmit }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Debug config structure
  console.log('DisplayWorkflow: Full config received:', JSON.stringify(config, null, 2));

  // Handle both old format (workflow object) and new format (direct properties)
  let workflowData: any;
  
  if (config.workflow) {
    // Old format: workflow object
    console.log('🔄 Converting workflow object to direct properties');
    
    // Normalize steps to have consistent field names
    const normalizedSteps = (config.workflow.steps || config.steps || []).map(step => ({
      ...step,
      type: step.type || 'action',
      app: step.app || step.toolkit || 'Unknown'
    }));
    
    workflowData = {
      workflowName: config.workflow.name || config.workflowName || 'Workflow',
      workflowDescription: config.workflow.description || config.workflowDescription,
      workflowStatus: config.workflow.status || config.workflowStatus,
      steps: normalizedSteps,
      schedule: config.workflow.schedule || config.schedule,
      estimatedTime: config.workflow.estimatedTime || config.estimatedTime,
      additionalInfo: config.workflow.additionalInfo || config.additionalInfo,
      requiresApproval: config.workflow.requiresApproval || config.requiresApproval,
      approveButtonText: config.workflow.approveButtonText || config.approveButtonText,
      rejectButtonText: config.workflow.rejectButtonText || config.rejectButtonText,
      showContinueButton: config.workflow.showContinueButton || config.showContinueButton
    };
  } else {
    // New format: direct properties
    const normalizedSteps = (config.steps || []).map(step => ({
      ...step,
      type: step.type || 'action',
      app: step.app || step.toolkit || 'Unknown'
    }));
    
    workflowData = {
      ...config,
      steps: normalizedSteps
    };
  }

  console.log('✅ Processed workflow data:', workflowData);

  const handleApprove = () => {
    if (workflowData.requiresApproval) {
      setIsSubmitting(true);
      onSubmit({
        field: config.field,
        value: true,
        display_value: 'Workflow approved'
      });
    }
  };

  const handleReject = () => {
    if (workflowData.requiresApproval) {
      onSubmit({
        field: config.field,
        value: false,
        display_value: 'Workflow rejected'
      });
    }
  };

  const getStepIcon = (type: string) => {
    switch (type) {
      case 'trigger':
        return <Zap className="w-5 h-5" />;
      case 'action':
        return <Play className="w-5 h-5" />;
      case 'condition':
        return <CheckCircle2 className="w-5 h-5" />;
      default:
        return <ChevronRight className="w-5 h-5" />;
    }
  };

  const getStepColor = (type: string) => {
    switch (type) {
      case 'trigger':
        return 'from-yellow-50 to-orange-50 border-yellow-200';
      case 'action':
        return 'from-blue-50 to-indigo-50 border-blue-200';
      case 'condition':
        return 'from-purple-50 to-pink-50 border-purple-200';
      default:
        return 'from-gray-50 to-slate-50 border-gray-200';
    }
  };

  const getIconBgColor = (type: string) => {
    switch (type) {
      case 'trigger':
        return 'bg-yellow-500';
      case 'action':
        return 'bg-blue-500';
      case 'condition':
        return 'bg-purple-500';
      default:
        return 'bg-gray-500';
    }
  };

  return (
    <div className="bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-200 rounded-xl p-6 my-4 shadow-lg">
      {/* Header */}
      <div className="flex items-start gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-full flex items-center justify-center flex-shrink-0 shadow-md">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        <div className="flex-1">
          <h3 className="text-xl font-bold text-gray-900 mb-1">
            {workflowData.workflowName}
          </h3>
          {workflowData.workflowDescription && (
            <p className="text-sm text-gray-600">{workflowData.workflowDescription}</p>
          )}
        </div>
        {workflowData.workflowStatus && (
          <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
            workflowData.workflowStatus === 'active' ? 'bg-green-100 text-green-700' :
            workflowData.workflowStatus === 'draft' ? 'bg-yellow-100 text-yellow-700' :
            'bg-gray-100 text-gray-700'
          }`}>
            {workflowData.workflowStatus}
          </div>
        )}
      </div>

      {/* Metadata */}
      {(workflowData.schedule || workflowData.estimatedTime) && (
        <div className="flex flex-wrap gap-3 mb-6">
          {workflowData.schedule && (
            <div className="flex items-center gap-2 px-3 py-2 bg-white rounded-lg border border-gray-200">
              <Clock className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-700">
                <span className="font-medium">Schedule:</span> {workflowData.schedule}
              </span>
            </div>
          )}
          {workflowData.estimatedTime && (
            <div className="flex items-center gap-2 px-3 py-2 bg-white rounded-lg border border-gray-200">
              <Zap className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-700">
                <span className="font-medium">Est. Time:</span> {workflowData.estimatedTime}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Workflow Steps */}
      <div className="space-y-3 mb-6">
        <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">
          Workflow Steps
        </h4>
        
        {(workflowData.steps || []).map((step, index) => (
          <React.Fragment key={step.id || index}>
            <div className={`bg-gradient-to-r ${getStepColor(step.type)} rounded-lg p-4 border-2 shadow-sm`}>
              <div className="flex items-start gap-3">
                {/* Step Number & Icon */}
                <div className="flex flex-col items-center gap-1">
                  <div className={`w-10 h-10 ${getIconBgColor(step.type)} rounded-full flex items-center justify-center text-white shadow`}>
                    {getStepIcon(step.type)}
                  </div>
                  <span className="text-xs font-semibold text-gray-500">
                    {index + 1}
                  </span>
                </div>

                {/* Step Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-white/70">
                      {(step.type || 'action').toUpperCase()}
                    </span>
                    <span className="text-sm font-semibold text-gray-900">
                      {step.app || step.toolkit || 'Unknown'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 font-medium mb-1">
                    {step.action}
                  </p>
                  {step.description && (
                    <p className="text-xs text-gray-600 mt-1">
                      {step.description}
                    </p>
                  )}
                  
                  {/* Step Parameters */}
                  {step.parameters && Object.keys(step.parameters).length > 0 && (
                    <div className="mt-2 pt-2 border-t border-gray-200/50">
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(step.parameters).map(([key, value]) => (
                          <div key={key} className="text-xs bg-white/60 px-2 py-1 rounded">
                            <span className="font-medium text-gray-700">{key}:</span>{' '}
                            <span className="text-gray-600">
                              {typeof value === 'string' && value.length > 30
                                ? `${value.substring(0, 30)}...`
                                : String(value)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Connector Line */}
            {index < (workflowData.steps || []).length - 1 && (
              <div className="flex justify-center">
                <ChevronRight className="w-5 h-5 text-gray-400 rotate-90" />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Additional Info */}
      {workflowData.additionalInfo && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-blue-800">{workflowData.additionalInfo}</p>
        </div>
      )}

      {/* Action Buttons */}
      {workflowData.requiresApproval && (
        <div className="flex gap-3 pt-4 border-t border-purple-200">
          <button
            onClick={handleApprove}
            disabled={isSubmitting}
            className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:from-purple-400 disabled:to-indigo-400 text-white px-6 py-3 rounded-lg font-semibold transition-all flex items-center justify-center gap-2 shadow-md"
          >
            <CheckCircle2 className="w-5 h-5" />
            {isSubmitting ? 'Approving...' : workflowData.approveButtonText || 'Approve & Create'}
          </button>
          
          <button
            onClick={handleReject}
            disabled={isSubmitting}
            className="px-6 py-3 border-2 border-gray-300 hover:border-red-400 hover:bg-red-50 rounded-lg font-semibold text-gray-700 hover:text-red-700 transition-all flex items-center gap-2"
          >
            <XCircle className="w-5 h-5" />
            {workflowData.rejectButtonText || 'Reject'}
          </button>
        </div>
      )}

      {!workflowData.requiresApproval && workflowData.showContinueButton && (
        <div className="flex justify-end pt-4 border-t border-purple-200">
          <button
            onClick={() => onSubmit({ field: config.field, value: true, display_value: 'Acknowledged' })}
            className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2.5 rounded-lg font-medium transition-colors flex items-center gap-2"
          >
            Got it, continue
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default DisplayWorkflow;

