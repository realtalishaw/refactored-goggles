import React, { useState } from 'react';
import type { WeaveComponentProps, AskForNumberComponent } from './types';
import { Hash } from 'lucide-react';

/**
 * Number input component with min/max validation
 */
const AskForNumber: React.FC<WeaveComponentProps<AskForNumberComponent>> = ({ config, onSubmit }) => {
  const [number, setNumber] = useState<string>(config.min?.toString() || '');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const numValue = parseFloat(number);
    
    if (isNaN(numValue)) {
      setError('Please enter a valid number');
      return;
    }
    
    if (config.min !== undefined && numValue < config.min) {
      setError(`Minimum value is ${config.min}`);
      return;
    }
    
    if (config.max !== undefined && numValue > config.max) {
      setError(`Maximum value is ${config.max}`);
      return;
    }
    
    setIsSubmitting(true);
    const displayValue = config.unit ? `${numValue} ${config.unit}` : numValue.toString();
    
    onSubmit({ 
      field: config.field, 
      value: numValue,
      display_value: displayValue
    });
  };

  return (
    <div className="bg-gradient-to-br from-cyan-50 to-blue-50 border border-cyan-200 rounded-xl p-6 my-4 shadow-sm">
      <form onSubmit={handleSubmit}>
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 bg-cyan-500 rounded-full flex items-center justify-center flex-shrink-0">
            <Hash className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              {config.question}
            </h3>
            {config.helpText && (
              <p className="text-sm text-gray-600 mb-3">{config.helpText}</p>
            )}
            
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden flex items-center">
              <input
                type="number"
                value={number}
                onChange={(e) => {
                  setNumber(e.target.value);
                  setError('');
                }}
                min={config.min}
                max={config.max}
                step={config.step || 1}
                className="flex-1 px-4 py-3 text-base text-gray-900 border-none focus:outline-none focus:ring-2 focus:ring-cyan-500"
                required
              />
              {config.unit && (
                <span className="px-3 text-gray-600 font-medium">{config.unit}</span>
              )}
            </div>
            
            {error && (
              <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {error}
              </p>
            )}
            
            {(config.min !== undefined || config.max !== undefined) && !error && (
              <p className="text-xs text-gray-500 mt-2">
                {config.min !== undefined && config.max !== undefined
                  ? `Value must be between ${config.min} and ${config.max}`
                  : config.min !== undefined
                  ? `Minimum: ${config.min}`
                  : `Maximum: ${config.max}`}
              </p>
            )}
          </div>
        </div>
        
        <div className="flex justify-end gap-3">
          <button
            type="submit"
            disabled={isSubmitting || !number}
            className="bg-cyan-600 hover:bg-cyan-700 disabled:bg-cyan-400 text-white px-6 py-2.5 rounded-lg font-medium transition-colors flex items-center gap-2"
          >
            {isSubmitting ? 'Submitting...' : 'Continue'}
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
};

export default AskForNumber;

