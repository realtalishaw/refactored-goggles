import React, { useState } from 'react';
import type { ToolCall } from '../types';

interface ToolCallsDisplayProps {
  toolCalls: ToolCall[];
}

export const ToolCallsDisplay: React.FC<ToolCallsDisplayProps> = ({ toolCalls }) => {
  const [expandedCalls, setExpandedCalls] = useState<Set<number>>(new Set());

  if (!toolCalls || toolCalls.length === 0) {
    return null;
  }

  const toggleExpanded = (index: number) => {
    const newExpanded = new Set(expandedCalls);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedCalls(newExpanded);
  };

  return (
    <div className="mt-3 border-l-4 border-blue-400 bg-blue-50/50 dark:bg-blue-900/10 rounded-r-lg overflow-hidden">
      <div className="px-4 py-3 bg-blue-100/50 dark:bg-blue-900/20">
        <div className="flex items-center gap-3 text-blue-800 dark:text-blue-200">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="font-semibold">🔧 MCP Tool Calls</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400">
            <span className="px-2 py-1 bg-blue-200 dark:bg-blue-800 rounded-full">
              {toolCalls.length} calls
            </span>
          </div>
        </div>
      </div>
      
      <div className="px-4 pb-4 space-y-3 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
        <div className="text-xs text-blue-600 dark:text-blue-400 font-medium uppercase tracking-wide">
          External API Function Calls
        </div>
      
      {toolCalls.map((toolCall, index) => {
        const isExpanded = expandedCalls.has(index);
        let parsedArgs = null;
        
        try {
          parsedArgs = toolCall.function.arguments 
            ? JSON.parse(toolCall.function.arguments) 
            : null;
        } catch (e) {
          // Arguments might still be streaming or malformed
        }

        return (
          <div
            key={toolCall.id || index}
            className="border border-blue-200 dark:border-blue-800 rounded-lg overflow-hidden bg-blue-50/30 dark:bg-blue-900/10"
          >
            <button
              onClick={() => toggleExpanded(index)}
              className="w-full px-4 py-3 hover:bg-blue-100/50 dark:hover:bg-blue-900/20 transition-colors flex items-center justify-between text-sm"
            >
              <span className="flex items-center gap-3 text-blue-800 dark:text-blue-200">
                <span className="font-mono font-semibold">{toolCall.function.name || 'Unknown'}</span>
                <span className="px-2 py-1 bg-blue-200 dark:bg-blue-800 rounded text-xs">
                  {toolCall.type}
                </span>
              </span>
              <svg
                className={`w-5 h-5 transition-transform text-blue-600 dark:text-blue-400 ${isExpanded ? 'rotate-180' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            
            {isExpanded && (
              <div className="p-3 space-y-2">
                <div>
                  <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                    Tool ID
                  </div>
                  <div className="text-xs font-mono text-gray-700 dark:text-gray-300">
                    {toolCall.id || 'N/A'}
                  </div>
                </div>
                
                {parsedArgs ? (
                  <div>
                    <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                      Arguments
                    </div>
                    <pre className="text-xs bg-gray-100 dark:bg-gray-900 p-2 rounded overflow-x-auto">
                      {JSON.stringify(parsedArgs, null, 2)}
                    </pre>
                  </div>
                ) : toolCall.function.arguments ? (
                  <div>
                    <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                      Raw Arguments
                    </div>
                    <pre className="text-xs bg-gray-100 dark:bg-gray-900 p-2 rounded overflow-x-auto">
                      {toolCall.function.arguments}
                    </pre>
                  </div>
                ) : (
                  <div className="text-xs text-gray-500 dark:text-gray-400 italic">
                    No arguments
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
      </div>
    </div>
  );
};

