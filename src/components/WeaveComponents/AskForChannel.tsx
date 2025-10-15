import React, { useState } from 'react';
import type { WeaveComponentProps, AskForChannelComponent } from './types';
import { Hash } from 'lucide-react';

/**
 * Channel selection component for Slack, Discord, etc.
 */
const AskForChannel: React.FC<WeaveComponentProps<AskForChannelComponent>> = ({ config, onSubmit }) => {
  const [channel, setChannel] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Ensure channel starts with # for platforms that use it
    let formattedChannel = channel.trim();
    if ((config.platform === 'slack' || config.platform === 'discord') && !formattedChannel.startsWith('#')) {
      formattedChannel = `#${formattedChannel}`;
    }
    
    onSubmit({ 
      field: config.field, 
      value: formattedChannel,
      display_value: formattedChannel
    });
  };

  const getPlatformColor = () => {
    switch (config.platform) {
      case 'slack': return 'from-purple-50 to-pink-50 border-purple-200';
      case 'discord': return 'from-indigo-50 to-blue-50 border-indigo-200';
      case 'telegram': return 'from-sky-50 to-cyan-50 border-sky-200';
      default: return 'from-gray-50 to-slate-50 border-gray-200';
    }
  };

  const getPlatformIconColor = () => {
    switch (config.platform) {
      case 'slack': return 'bg-purple-500';
      case 'discord': return 'bg-indigo-500';
      case 'telegram': return 'bg-sky-500';
      default: return 'bg-gray-500';
    }
  };

  const getPlatformButtonColor = () => {
    switch (config.platform) {
      case 'slack': return 'bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 focus:ring-purple-500';
      case 'discord': return 'bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 focus:ring-indigo-500';
      case 'telegram': return 'bg-sky-600 hover:bg-sky-700 disabled:bg-sky-400 focus:ring-sky-500';
      default: return 'bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 focus:ring-gray-500';
    }
  };

  return (
    <div className={`bg-gradient-to-br ${getPlatformColor()} rounded-xl p-6 my-4 shadow-sm`}>
      <form onSubmit={handleSubmit}>
        <div className="flex items-start gap-3 mb-4">
          <div className={`w-10 h-10 ${getPlatformIconColor()} rounded-full flex items-center justify-center flex-shrink-0`}>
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
              {(config.platform === 'slack' || config.platform === 'discord') && (
                <span className="px-3 text-gray-500 text-lg font-medium">#</span>
              )}
              <input
                type="text"
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                placeholder={config.placeholder || 'general'}
                className="flex-1 px-4 py-3 text-base text-gray-900 border-none focus:outline-none focus:ring-2 focus:ring-current"
                required
              />
            </div>
            
            {config.platform && (
              <p className="text-xs text-gray-500 mt-2">
                {config.platform.charAt(0).toUpperCase() + config.platform.slice(1)} channel
              </p>
            )}
          </div>
        </div>
        
        <div className="flex justify-end gap-3">
          <button
            type="submit"
            disabled={isSubmitting || !channel.trim()}
            className={`${getPlatformButtonColor()} text-white px-6 py-2.5 rounded-lg font-medium transition-colors flex items-center gap-2`}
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

export default AskForChannel;

