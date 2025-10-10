import React, { useState } from 'react';

interface ExecutedTool {
  name: string;
  index: number;
  type: string;
  result?: any;
  error?: string;
}

interface ExecutedToolsDisplayProps {
  executedTools: ExecutedTool[];
}

export const ExecutedToolsDisplay: React.FC<ExecutedToolsDisplayProps> = ({ executedTools }) => {
  const [expandedTools, setExpandedTools] = useState<Set<number>>(new Set());

  if (!executedTools || executedTools.length === 0) {
    return null;
  }

  const toggleExpanded = (index: number) => {
    const newExpanded = new Set(expandedTools);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedTools(newExpanded);
  };

  return (
    <div className="mt-3 border-l-4 border-green-400 bg-green-50/50 dark:bg-green-900/10 rounded-r-lg overflow-hidden">
      <div className="px-4 py-3 bg-green-100/50 dark:bg-green-900/20">
        <div className="flex items-center gap-3 text-green-800 dark:text-green-200">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="font-semibold">✅ Tool Results</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-green-600 dark:text-green-400">
            <span className="px-2 py-1 bg-green-200 dark:bg-green-800 rounded-full">
              {executedTools.length} executed
            </span>
          </div>
        </div>
      </div>
      
      <div className="px-4 pb-4 space-y-3 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
        <div className="text-xs text-green-600 dark:text-green-400 font-medium uppercase tracking-wide">
          MCP Tool Execution Results
        </div>
      
        {executedTools.map((tool, index) => {
          const isExpanded = expandedTools.has(index);
          const hasError = !!tool.error;
          const hasResult = !!tool.result;

          return (
            <div
              key={`${tool.name}-${index}`}
              className={`border rounded-lg overflow-hidden ${
                hasError 
                  ? 'border-red-200 bg-red-50/30 dark:bg-red-900/10' 
                  : 'border-green-200 bg-green-50/30 dark:bg-green-900/10'
              }`}
            >
              <button
                onClick={() => toggleExpanded(index)}
                className="w-full px-4 py-3 hover:bg-green-100/50 dark:hover:bg-green-900/20 transition-colors flex items-center justify-between text-sm"
              >
                <span className="flex items-center gap-3 text-green-800 dark:text-green-200">
                  <span className="font-mono font-semibold">{tool.name}</span>
                  <span className={`px-2 py-1 rounded text-xs ${
                    hasError 
                      ? 'bg-red-200 dark:bg-red-800 text-red-800 dark:text-red-200' 
                      : 'bg-green-200 dark:bg-green-800 text-green-800 dark:text-green-200'
                  }`}>
                    {hasError ? 'Error' : 'Success'}
                  </span>
                </span>
                <svg
                  className={`w-5 h-5 transition-transform text-green-600 dark:text-green-400 ${isExpanded ? 'rotate-180' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              
              {isExpanded && (
                <div className="p-3 space-y-2">
                  {hasError ? (
                    <div>
                      <div className="text-xs font-semibold text-red-600 dark:text-red-400 mb-1">
                        Error
                      </div>
                      <div className="text-sm text-red-800 dark:text-red-200 bg-red-100 dark:bg-red-900/30 p-2 rounded">
                        {tool.error}
                      </div>
                    </div>
                  ) : hasResult ? (
                    <div>
                      <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                        Result
                      </div>
                      <pre className="text-xs bg-gray-100 dark:bg-gray-900 p-2 rounded overflow-x-auto">
                        {typeof tool.result === 'string' 
                          ? tool.result 
                          : JSON.stringify(tool.result, null, 2)
                        }
                      </pre>
                    </div>
                  ) : (
                    <div className="text-xs text-gray-500 dark:text-gray-400 italic">
                      No result data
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
