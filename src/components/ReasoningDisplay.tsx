import React, { useState } from 'react';
import type { ReasoningToken } from '../types';

interface ReasoningDisplayProps {
  reasoning: ReasoningToken[];
}

export const ReasoningDisplay: React.FC<ReasoningDisplayProps> = ({ reasoning }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!reasoning || reasoning.length === 0) {
    return null;
  }

  // Combine all reasoning text and deduplicate
  const allText = reasoning.map(r => r.text).join('');
  
  // Simple deduplication - remove repeated phrases
  const deduplicatedText = allText
    .replace(/(.{10,}?)\1{2,}/g, '$1') // Remove 3+ repetitions of phrases
    .replace(/(\w+\s+\w+\s+\w+)\s+\1/g, '$1') // Remove immediate word phrase repetitions
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim();
  
  // Group by channel if there are multiple channels
  const byChannel = reasoning.reduce((acc, token) => {
    if (!acc[token.channel]) {
      acc[token.channel] = [];
    }
    acc[token.channel].push(token.text);
    return acc;
  }, {} as Record<string, string[]>);

  // Deduplicate within each channel
  Object.keys(byChannel).forEach(channel => {
    const channelText = byChannel[channel].join('');
    byChannel[channel] = [channelText
      .replace(/(.{10,}?)\1{2,}/g, '$1')
      .replace(/(\w+\s+\w+\s+\w+)\s+\1/g, '$1')
      .replace(/\s+/g, ' ')
      .trim()];
  });

  // Calculate total character count for display
  const totalChars = deduplicatedText.length;

  return (
    <div className="mt-3 border-l-4 border-purple-300 bg-purple-50/50 dark:bg-purple-900/10 rounded-r-lg overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-3 hover:bg-purple-100/50 dark:hover:bg-purple-900/20 transition-colors flex items-center justify-between text-sm"
      >
        <span className="flex items-center gap-3 text-purple-800 dark:text-purple-200">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
            <span className="font-semibold">🧠 AI Reasoning Process</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-purple-600 dark:text-purple-400">
            <span className="px-2 py-1 bg-purple-200 dark:bg-purple-800 rounded-full">
              {reasoning.length} tokens
            </span>
            <span className="px-2 py-1 bg-purple-200 dark:bg-purple-800 rounded-full">
              {totalChars} chars
            </span>
          </div>
        </span>
        <svg
          className={`w-5 h-5 transition-transform text-purple-600 dark:text-purple-400 ${isExpanded ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      
      {isExpanded && (
        <div className="px-4 pb-4 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
          <div className="text-xs text-purple-600 dark:text-purple-400 mb-3 font-medium uppercase tracking-wide">
            Internal AI Thinking Process
          </div>
          {Object.keys(byChannel).length > 1 ? (
            // Multiple channels - show grouped
            <div className="space-y-4">
              {Object.entries(byChannel).map(([channel, texts]) => (
                <div key={channel} className="border-l-2 border-purple-200 pl-3">
                  <div className="text-xs font-bold text-purple-700 dark:text-purple-300 uppercase mb-2 tracking-wide">
                    {channel}
                  </div>
                  <div className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap leading-relaxed font-mono">
                    {texts.join('')}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            // Single channel - show combined text
            <div className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap leading-relaxed border-l-2 border-purple-200 pl-3">
              {deduplicatedText}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

