import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, CheckCircle, AlertCircle, Settings, Trash2, ArrowRight, MessageSquare, Loader2 } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import type { App, ConnectedAccount } from '../types';
import { useUser } from '@clerk/clerk-react';

const AppsPage = () => {
  const { user } = useUser();
  const [searchQuery, setSearchQuery] = useState('');
  const [connectedAccounts, setConnectedAccounts] = useState<ConnectedAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [disconnectingApps, setDisconnectingApps] = useState<Set<string>>(new Set());

  // Fallback emojis for when images fail to load
  const getAppEmoji = (appName: string) => {
    const emojiMap: { [key: string]: string } = {
      'gmail': '📧',
      'slack': '💬',
      'googlecalendar': '📅',
      'discord': '🎮',
      'notion': '📝',
      'trello': '📋',
      'asana': '📊',
      'zoom': '📹',
      'figma': '🎨',
      'stripe': '💳',
      'canva': '🎨',
      'coinbase': '₿',
      'dropbox': '📁',
      'excel': '📊',
      'facebook': '👥',
      'foursquare': '📍',
      'google_maps': '🗺️',
      'googledocs': '📄',
      'googledrive': '💾',
      'googlephotos': '📸',
      'googlesheets': '📈',
      'googleslides': '📽️',
      'googletasks': '✅',
      'instagram': '📷',
      'linkedin': '💼',
      'listennotes': '🎧',
      'one_drive': '☁️',
      'pexels': '📸',
      'pushbullet': '📱',
      'reddit': '🤖',
      'shopify': '🛒',
      'splitwise': '💰',
      'spotify': '🎵',
      'survey_monkey': '📋',
      'telegram': '✈️',
      'ticktick': '⏰',
      'tiktok': '🎬',
      'tinypng': '🗜️',
      'todoist': '✅',
      'twitter': '🐦',
      'whatsapp': '💬',
      'ynab': '💰',
      'youtube': '📺'
    };
    
    const lowerName = appName.toLowerCase();
    return emojiMap[lowerName] || '🔧';
  };

  // Fetch connected accounts from API
  useEffect(() => {
    const fetchConnectedAccounts = async () => {
      if (!user?.id) {
        console.log('No user ID, skipping fetch');
        return;
      }
      
      console.log('=== FETCHING CONNECTED ACCOUNTS ===');
      console.log('User ID:', user.id);
      
      try {
        setLoading(true);
        const url = `http://localhost:3001/api/users/${user.id}/connected-accounts`;
        console.log('Fetching from:', url);
        
        const response = await fetch(url);
        console.log('Response status:', response.status);
        console.log('Response ok:', response.ok);
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Connected accounts data:', data);
        setConnectedAccounts(data.connectedAccounts || []);
        setError(null);
      } catch (err) {
        console.error('Error fetching connected accounts:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch connected accounts');
      } finally {
        setLoading(false);
      }
    };

    fetchConnectedAccounts();
  }, [user?.id]);

  // Transform connected accounts to app format for display
  const apps = connectedAccounts.map(account => ({
    id: account.composio_account_id,
    name: account.toolkit_name,
    description: `Connected ${account.toolkit_name} account`,
    logo: getAppEmoji(account.toolkit_name),
    category: 'Connected Apps',
    isConnected: true,
    needsReauth: account.status === 'error',
    connectedAccount: account
  }));

  const filteredApps = apps.filter(app =>
    app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    app.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    app.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const connectedApps = filteredApps.filter(app => app.isConnected);
  const availableApps = filteredApps.filter(app => !app.isConnected);

  const getStatusIcon = (app: App) => {
    if (app.needsReauth) {
      return <AlertCircle className="w-5 h-5 text-yellow-500" />;
    }
    if (app.isConnected) {
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    }
    return null;
  };

  const getStatusText = (app: App) => {
    if (app.needsReauth) return 'Needs Reauth';
    if (app.isConnected) return 'Connected';
    return 'Not Connected';
  };

  const getStatusColor = (app: App) => {
    if (app.needsReauth) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    if (app.isConnected) return 'text-green-600 bg-green-50 border-green-200';
    return 'text-gray-600 bg-gray-50 border-gray-200';
  };

  const handleDisconnectApp = async (app: App) => {
    console.log('=== DISCONNECT APP CLICKED ===');
    console.log('App:', app);
    console.log('User ID:', user?.id);
    console.log('Connected Account:', app.connectedAccount);
    
    if (!user?.id || !app.connectedAccount) {
      console.log('Error: Missing user ID or connected account');
      return;
    }

    try {
      console.log('Setting disconnecting state for app:', app.id);
      setDisconnectingApps(prev => new Set(prev).add(app.id));
      
      const url = `http://localhost:3001/api/users/${user.id}/connected-accounts/${app.connectedAccount.composio_account_id}`;
      console.log('Making DELETE request to:', url);
      
      const response = await fetch(url, {
        method: 'DELETE'
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      if (!response.ok) {
        const errorData = await response.json();
        console.log('Error data:', errorData);
        throw new Error(errorData.error || 'Failed to disconnect app');
      }

      const data = await response.json();
      console.log('Disconnect success data:', data);

      // Remove from local state
      setConnectedAccounts(prev => 
        prev.filter(account => account.composio_account_id !== app.connectedAccount?.composio_account_id)
      );
      
      console.log('App disconnected successfully');
      
    } catch (error) {
      console.error('Error disconnecting app:', error);
      alert(error instanceof Error ? error.message : 'Failed to disconnect app');
    } finally {
      console.log('Clearing disconnecting state for app:', app.id);
      setDisconnectingApps(prev => {
        const newSet = new Set(prev);
        newSet.delete(app.id);
        return newSet;
      });
    }
  };

  return (
    <div className="flex h-screen bg-[#F8F8F8]">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden bg-white">
        {/* Banner */}
        <div className="relative bg-gradient-to-r from-orange-400 via-pink-500 to-purple-600 rounded-2xl m-6 p-8 text-white overflow-hidden">
          {/* Background app icons */}
          <div className="absolute inset-0 opacity-20">
            <div className="grid grid-cols-8 gap-4 h-full">
              {Array.from({ length: 40 }).map((_, i) => (
                <div key={i} className="flex items-center justify-center text-2xl">
                  📱
                </div>
              ))}
            </div>
          </div>
          
          <div className="relative z-10 text-center">
            <h1 className="text-2xl font-bold mb-4">Use Weave across 500+ apps</h1>
            <button className="bg-black text-white px-6 py-3 rounded-lg font-medium hover:bg-gray-800 transition-colors flex items-center space-x-2 mx-auto">
              <span>Install Weave in Cursor</span>
              <span className="text-xs">↓</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-6xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Your Apps</h2>
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Search apps"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-64 pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <Link
                  to="/marketplace"
                  className="flex items-center space-x-2 px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors"
                >
                  <span>Browse Apps</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Toggle */}
            <div className="flex items-center space-x-3 mb-8">
              <span className="text-sm font-medium text-gray-700">Show Connected Apps</span>
              <div className="relative inline-block w-10 mr-2 align-middle select-none">
                <input type="checkbox" name="toggle" id="toggle" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer"/>
                <label htmlFor="toggle" className="toggle-label block overflow-hidden h-6 rounded-full bg-gray-300 cursor-pointer"></label>
              </div>
            </div>

            {/* Loading State */}
            {loading && (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <Loader2 className="w-12 h-12 animate-spin text-blue-500 mx-auto mb-4" />
                  <p className="text-gray-600">Loading your connected apps...</p>
                </div>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">⚠️</div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Error loading apps</h3>
                <p className="text-gray-600 mb-6">{error}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="px-6 py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors"
                >
                  Try Again
                </button>
              </div>
            )}

            {/* Empty State */}
            {!loading && !error && connectedApps.length === 0 && (
              <div className="bg-gray-100 rounded-2xl p-12 text-center">
                <div className="text-6xl mb-4">📱</div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No apps connected yet</h3>
                <p className="text-lg font-bold text-gray-700 mb-2">Connect your first app from the marketplace</p>
                <p className="text-gray-600 mb-6">Browse available integrations and enable the apps you want to use with Weave.</p>
                <Link
                  to="/marketplace"
                  className="px-6 py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors inline-flex items-center space-x-2"
                >
                  <span>Browse Apps</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}

            {/* Connected Apps */}
            {!loading && !error && connectedApps.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {connectedApps.map((app) => (
                  <div
                    key={app.id}
                    className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <div className="text-2xl">{app.logo}</div>
                        <div>
                          <h3 className="font-semibold text-gray-900">{app.name}</h3>
                          <p className="text-sm text-gray-500">{app.category}</p>
                        </div>
                      </div>
                      {getStatusIcon(app)}
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-4">{app.description}</p>
                    
                    <div className="flex items-center justify-between">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(app)}`}>
                        {getStatusText(app)}
                      </span>
                      <div className="flex items-center space-x-2">
                        <button className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
                          <Settings className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDisconnectApp(app)}
                          disabled={disconnectingApps.has(app.id)}
                          className="p-2 text-gray-400 hover:text-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                        >
                          {disconnectingApps.has(app.id) ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

    </div>
  );
};

export default AppsPage;

