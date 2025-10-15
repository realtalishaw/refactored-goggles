import React, { useState } from 'react';
import type { WeaveComponentProps, AskForConfirmationComponent } from './types';
import { AlertCircle } from 'lucide-react';

/**
 * Confirmation component for yes/no decisions
 */
const AskForConfirmation: React.FC<WeaveComponentProps<AskForConfirmationComponent>> = ({ config, onSubmit }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleConfirm = (confirmed: boolean) => {
    setIsSubmitting(true);
    onSubmit({ 
      field: config.field, 
      value: confirmed,
      display_value: confirmed ? (config.confirmText || 'Yes') : (config.cancelText || 'No')
    });
  };

  return (
    <div className="bg-gradient-to-br from-yellow-50 to-amber-50 border border-yellow-200 rounded-xl p-6 my-4 shadow-sm">
      <div className="flex items-start gap-3 mb-6">
        <div className="w-10 h-10 bg-yellow-500 rounded-full flex items-center justify-center flex-shrink-0">
          <AlertCircle className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            {config.question}
          </h3>
          {config.description && (
            <p className="text-sm text-gray-600 mt-2">{config.description}</p>
          )}
        </div>
      </div>
      
      <div className="flex justify-end gap-3">
        <button
          onClick={() => handleConfirm(false)}
          disabled={isSubmitting}
          className="border border-gray-300 hover:bg-gray-50 disabled:bg-gray-100 text-gray-700 px-6 py-2.5 rounded-lg font-medium transition-colors"
        >
          {config.cancelText || 'No, cancel'}
        </button>
        <button
          onClick={() => handleConfirm(true)}
          disabled={isSubmitting}
          className="bg-yellow-600 hover:bg-yellow-700 disabled:bg-yellow-400 text-white px-6 py-2.5 rounded-lg font-medium transition-colors flex items-center gap-2"
        >
          {isSubmitting ? 'Confirming...' : (config.confirmText || 'Yes, continue')}
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default AskForConfirmation;

