import React, { useState } from 'react';
import type { WeaveComponentProps, AskForChoiceComponent } from './types';
import { ListChecks } from 'lucide-react';

/**
 * Multiple choice selection component
 */
const AskForChoice: React.FC<WeaveComponentProps<AskForChoiceComponent>> = ({ config, onSubmit }) => {
  const [selected, setSelected] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Debug: Log the config to understand what's being passed
  console.log('AskForChoice: Full config received:', JSON.stringify(config, null, 2));

  // Validate config and provide fallbacks
  if (!config) {
    console.error('AskForChoice: Config is null/undefined');
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-700">Error: No configuration provided</p>
      </div>
    );
  }

  if (!config.options || !Array.isArray(config.options)) {
    console.error('AskForChoice: Options array is missing or invalid:', config.options);
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-700">Error: Invalid choice options</p>
        <p className="text-sm text-red-600 mt-2">Expected an array of options with label and value properties</p>
      </div>
    );
  }

  if (config.options.length === 0) {
    console.error('AskForChoice: Options array is empty');
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-700">Error: No choice options available</p>
      </div>
    );
  }

  const handleToggle = (value: string) => {
    if (config.multiple) {
      setSelected(prev => 
        prev.includes(value) 
          ? prev.filter(v => v !== value)
          : [...prev, value]
      );
    } else {
      setSelected([value]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const value = config.multiple ? selected : selected[0];
    const displayValue = config.multiple
      ? config.options.filter(opt => selected.includes(opt.value)).map(opt => opt.label).join(', ')
      : config.options.find(opt => opt.value === selected[0])?.label || selected[0];
    
    onSubmit({ 
      field: config.field, 
      value,
      display_value: displayValue
    });
  };

  return (
    <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-6 my-4 shadow-sm">
      <form onSubmit={handleSubmit}>
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 bg-amber-500 rounded-full flex items-center justify-center flex-shrink-0">
            <ListChecks className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              {config.question}
            </h3>
            {config.helpText && (
              <p className="text-sm text-gray-600 mb-3">{config.helpText}</p>
            )}
            {config.multiple && (
              <p className="text-xs text-gray-500 mb-3">Select one or more options</p>
            )}
            
            <div className="space-y-2">
              {config.options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleToggle(option.value)}
                  className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                    selected.includes(option.value)
                      ? 'border-amber-500 bg-amber-50 shadow-sm'
                      : 'border-gray-200 bg-white hover:border-amber-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded ${config.multiple ? '' : 'rounded-full'} border-2 flex items-center justify-center flex-shrink-0 ${
                      selected.includes(option.value)
                        ? 'border-amber-500 bg-amber-500'
                        : 'border-gray-300'
                    }`}>
                      {selected.includes(option.value) && (
                        <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">{option.label}</div>
                      {option.description && (
                        <div className="text-sm text-gray-600 mt-0.5">{option.description}</div>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
        
        <div className="flex justify-end gap-3">
          <button
            type="submit"
            disabled={isSubmitting || selected.length === 0}
            className="bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white px-6 py-2.5 rounded-lg font-medium transition-colors flex items-center gap-2"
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

export default AskForChoice;

