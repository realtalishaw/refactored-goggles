import React, { useState } from 'react';
import type { WeaveComponentProps, AskForTimeComponent } from './types';
import { Clock } from 'lucide-react';

/**
 * Time input component that converts user-friendly time to required formats
 * Handles conversion to cron expressions, ISO datetime, etc.
 */
const AskForTime: React.FC<WeaveComponentProps<AskForTimeComponent>> = ({ config, onSubmit }) => {
  const [time, setTime] = useState(config.defaultValue || '09:00');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    let value: string;
    let displayValue: string;

    if (config.format === 'cron') {
      // Convert time to cron expression
      const [hours, minutes] = time.split(':');
      
      // Generate cron based on frequency
      switch (config.frequency) {
        case 'daily':
        default:
          value = `${minutes} ${hours} * * *`;
          displayValue = `${time} daily`;
          break;
        case 'weekly':
          value = `${minutes} ${hours} * * 1`; // Mondays by default
          displayValue = `${time} every Monday`;
          break;
        case 'monthly':
          value = `${minutes} ${hours} 1 * *`; // 1st of month
          displayValue = `${time} on the 1st of each month`;
          break;
        case 'once':
          // For once, we'd need a specific date too, but for now just time
          value = time;
          displayValue = `${time} once`;
          break;
      }
    } else if (config.format === 'datetime') {
      // Convert to ISO 8601 datetime (using today's date as example)
      const now = new Date();
      const [hours, minutes] = time.split(':');
      now.setHours(parseInt(hours), parseInt(minutes), 0, 0);
      value = now.toISOString();
      displayValue = time;
    } else {
      // Just return the time as-is
      value = time;
      displayValue = time;
    }

    onSubmit({ field: config.field, value, display_value: displayValue });
  };

  return (
    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6 my-4 shadow-sm">
      <form onSubmit={handleSubmit}>
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
            <Clock className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              {config.question}
            </h3>
            {config.helpText && (
              <p className="text-sm text-gray-600 mb-3">{config.helpText}</p>
            )}
            
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full text-2xl font-medium text-gray-900 border-none focus:outline-none focus:ring-0"
                required
              />
              {config.format === 'cron' && config.frequency && (
                <p className="text-xs text-gray-500 mt-2">
                  Will run {config.frequency === 'daily' ? 'every day' : config.frequency} at this time
                </p>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex justify-end gap-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-2.5 rounded-lg font-medium transition-colors flex items-center gap-2"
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

export default AskForTime;

