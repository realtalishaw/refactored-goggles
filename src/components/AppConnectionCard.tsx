import React, { useState } from 'react';
import { CheckCircle, Loader2, ExternalLink } from 'lucide-react';
import type { App } from '../types';

interface AppConnectionCardProps {
  app: App;
  isConnecting: boolean;
  onConnect: (app: App) => void;
  showMessage?: boolean;
}

const AppConnectionCard: React.FC<AppConnectionCardProps> = ({
  app,
  isConnecting,
  onConnect,
  showMessage = false
}) => {
  const [isHovered, setIsHovered] = useState(false);

  const handleConnect = () => {
    console.log('AppConnectionCard handleConnect called');
    console.log('isConnecting:', isConnecting);
    console.log('app.isConnected:', app.isConnected);
    console.log('app:', app);
    
    if (!isConnecting && !app.isConnected) {
      console.log('Calling onConnect with app:', app);
      onConnect(app);
    } else {
      console.log('Not calling onConnect - isConnecting:', isConnecting, 'isConnected:', app.isConnected);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow">
      {showMessage && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-700">
            First you need to connect <strong>{app.name}</strong> to use this workflow.
          </p>
        </div>
      )}
      
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
            {app.logo ? (
              <img src={app.logo} alt={app.name} className="w-8 h-8 rounded" />
            ) : (
              <span className="text-2xl">{app.logo}</span>
            )}
          </div>
          <div className="flex items-center space-x-1">
            <span className="font-bold text-black">{app.name}</span>
            {app.isConnected && <CheckCircle className="w-4 h-4 text-orange-500" />}
          </div>
        </div>
      </div>
      
      <p className="text-sm text-gray-600 mb-4 line-clamp-2">{app.description}</p>
      
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
          {app.category}
        </span>
        <button
          onClick={handleConnect}
          disabled={app.isConnected || isConnecting}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors flex items-center space-x-2 ${
            app.isConnected
              ? 'bg-green-100 text-green-700 cursor-not-allowed'
              : isConnecting
              ? 'bg-gray-400 text-white cursor-not-allowed'
              : 'bg-black text-white hover:bg-gray-800'
          }`}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {isConnecting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>
            {app.isConnected ? 'Connected' : isConnecting ? 'Connecting...' : 'Enable App'}
          </span>
          {!app.isConnected && !isConnecting && (
            <ExternalLink className="w-4 h-4" />
          )}
        </button>
      </div>
    </div>
  );
};

export default AppConnectionCard;
