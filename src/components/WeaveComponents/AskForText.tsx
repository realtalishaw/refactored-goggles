import React, { useState } from 'react';
import type { WeaveComponentProps, AskForTextComponent } from './types';
import { MessageSquare } from 'lucide-react';

/**
 * Text input component (single or multi-line)
 */
const AskForText: React.FC<WeaveComponentProps<AskForTextComponent>> = ({ config, onSubmit }) => {
  const [text, setText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    onSubmit({ 
      field: config.field, 
      value: text.trim(),
      display_value: text.trim()
    });
  };

  const remainingChars = config.maxLength ? config.maxLength - text.length : null;

  return (
    <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-6 my-4 shadow-sm">
      <form onSubmit={handleSubmit}>
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
            <MessageSquare className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              {config.question}
            </h3>
            {config.helpText && (
              <p className="text-sm text-gray-600 mb-3">{config.helpText}</p>
            )}
            
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              {config.multiline ? (
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={config.placeholder || 'Type your response...'}
                  className="w-full px-4 py-3 text-base text-gray-900 border-none focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                  rows={4}
                  maxLength={config.maxLength}
                  required
                />
              ) : (
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={config.placeholder || 'Type your response...'}
                  className="w-full px-4 py-3 text-base text-gray-900 border-none focus:outline-none focus:ring-2 focus:ring-green-500"
                  maxLength={config.maxLength}
                  required
                />
              )}
            </div>
            
            {remainingChars !== null && (
              <p className={`text-xs mt-2 ${remainingChars < 20 ? 'text-orange-600' : 'text-gray-500'}`}>
                {remainingChars} characters remaining
              </p>
            )}
          </div>
        </div>
        
        <div className="flex justify-end gap-3">
          <button
            type="submit"
            disabled={isSubmitting || !text.trim()}
            className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-6 py-2.5 rounded-lg font-medium transition-colors flex items-center gap-2"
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

export default AskForText;

