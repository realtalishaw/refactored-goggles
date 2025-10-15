import React, { useState, useEffect } from 'react';
import { Search, Filter, Star, ExternalLink, CheckCircle, Bookmark, MessageSquare, Loader2, RefreshCw } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import type { App, ComposioIntegration } from '../types';
import { useUser } from '@clerk/clerk-react';

const MarketplacePage = () => {
  const { user } = useUser();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [apps, setApps] = useState<App[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connectingApps, setConnectingApps] = useState<Set<string>>(new Set());
  const [connectedAccounts, setConnectedAccounts] = useState<any[]>([]);
  const [refreshingCache, setRefreshingCache] = useState(false);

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

  const categories = [
    { name: 'All', displayName: 'All', icon: Bookmark, isActive: true },
    { name: 'collaboration-&-communication', displayName: 'Collaboration & Communication', icon: null },
    { name: 'communication', displayName: 'Communication', icon: null },
    { name: 'communication-&-messaging', displayName: 'Communication & Messaging', icon: null },
    { name: 'cryptocurrency', displayName: 'Cryptocurrency', icon: null },
    { name: 'data-&-analytics', displayName: 'Data & Analytics', icon: null },
    { name: 'design-&-creative-tools', displayName: 'Design & Creative Tools', icon: null },
    { name: 'document-&-file-management', displayName: 'Document & File Management', icon: null },
    { name: 'e-commerce', displayName: 'E-commerce', icon: null },
    { name: 'entertainment-&-media', displayName: 'Entertainment & Media', icon: null },
    { name: 'finance-&-accounting', displayName: 'Finance & Accounting', icon: null },
    { name: 'gaming', displayName: 'Gaming', icon: null },
    { name: 'image-optimization', displayName: 'Image Optimization', icon: null },
    { name: 'marketing-&-social-media', displayName: 'Marketing & Social Media', icon: null },
    { name: 'other-/-miscellaneous', displayName: 'Other / Miscellaneous', icon: null },
    { name: 'payment', displayName: 'Payment', icon: null },
    { name: 'photography', displayName: 'Photography', icon: null },
    { name: 'podcast', displayName: 'Podcast', icon: null },
    { name: 'productivity', displayName: 'Productivity', icon: null },
    { name: 'productivity-&-project-management', displayName: 'Productivity & Project Management', icon: null },
    { name: 'scheduling-&-booking', displayName: 'Scheduling & Booking', icon: null },
    { name: 'social', displayName: 'Social', icon: null },
    { name: 'social-media', displayName: 'Social Media', icon: null },
    { name: 'survey', displayName: 'Survey', icon: null }
  ];

  // Fetch integrations from cached API
  useEffect(() => {
    const fetchIntegrations = async () => {
      try {
        setLoading(true);
        
        // First try to get cached integrations from our API
        const response = await fetch('http://localhost:3001/api/integrations');
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success && data.items) {
          // Use cached data directly (already in App format)
          setApps(data.items);
          console.log(`📦 Loaded ${data.items.length} integrations from cache`);
        } else {
          throw new Error('Invalid response format from integrations API');
        }
        
        setError(null);
      } catch (err) {
        console.error('Error fetching integrations from cache:', err);
        
        // Fallback to direct API call if cache fails
        try {
          console.log('🔄 Falling back to direct API call...');
          const fallbackResponse = await fetch('https://api2.weave.cloud/api/integrations?offset=0&use_regular=true');
          
          if (!fallbackResponse.ok) {
            throw new Error(`HTTP error! status: ${fallbackResponse.status}`);
          }
          
          const fallbackData = await fallbackResponse.json();
          
          // Transform API data to match our App interface
          const transformedApps: App[] = fallbackData.items?.map((integration: any) => ({
            id: integration.id || integration.slug || integration.name,
            name: integration.name || integration.title || 'Unknown App',
            description: integration.description || integration.summary || 'No description available',
            logo: integration.logo || integration.icon || '🔧',
            category: integration.category || 'other-/-miscellaneous',
            isConnected: false, // Default to false, will be updated based on user's connected apps
            slug: integration.slug, // Composio toolkit slug
          })) || [];
          
          setApps(transformedApps);
          console.log(`🔄 Loaded ${transformedApps.length} integrations from direct API fallback`);
          setError(null);
        } catch (fallbackErr) {
          console.error('Error in fallback API call:', fallbackErr);
          setError(fallbackErr instanceof Error ? fallbackErr.message : 'Failed to fetch integrations');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchIntegrations();
  }, []);

  // Fetch user's connected accounts
  useEffect(() => {
    const fetchConnectedAccounts = async () => {
      if (!user?.id) return;
      
      try {
        const response = await fetch(`http://localhost:3001/api/users/${user.id}/connected-accounts`);
        if (response.ok) {
          const data = await response.json();
          setConnectedAccounts(data.connectedAccounts || []);
        }
      } catch (err) {
        console.error('Error fetching connected accounts:', err);
      }
    };

    fetchConnectedAccounts();
  }, [user?.id]);

  // Function to refresh integrations cache
  const refreshIntegrationsCache = async () => {
    try {
      setRefreshingCache(true);
      console.log('🔄 Refreshing integrations cache...');
      
      const response = await fetch('http://localhost:3001/api/integrations/refresh');
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.success && data.items) {
        setApps(data.items);
        console.log(`✅ Cache refreshed! Loaded ${data.items.length} integrations`);
        setError(null);
      } else {
        throw new Error('Invalid response format from refresh API');
      }
    } catch (err) {
      console.error('Error refreshing cache:', err);
      setError(err instanceof Error ? err.message : 'Failed to refresh cache');
    } finally {
      setRefreshingCache(false);
    }
  };

  const filteredApps = apps.map(app => {
    // Check if this app is connected
    const isConnected = connectedAccounts.some(account => 
      account.toolkit_slug === app.id || account.toolkit_name.toLowerCase() === app.name.toLowerCase()
    );
    
    return {
      ...app,
      isConnected
    };
  }).filter(app => {
    const matchesSearch = app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         app.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || app.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleConnectApp = async (app: App) => {
    if (!user?.id) {
      alert('Please sign in to connect apps');
      return;
    }

    if (app.isConnected) {
      alert('This app is already connected');
      return;
    }

    // Check if we have a valid Composio toolkit slug
    if (!app.slug) {
      alert('Error: This app does not have a valid Composio toolkit slug. Cannot connect.');
      return;
    }

    try {
      setConnectingApps(prev => new Set(prev).add(app.id));
      
      const requestBody = {
        toolkit_slug: app.slug,
        toolkit_name: app.name
      };
      
      console.log('=== FRONTEND CONNECT APP DEBUG ===');
      console.log('App object:', app);
      console.log('App slug:', app.slug);
      console.log('Request body:', requestBody);
      
      const response = await fetch(`http://localhost:3001/api/users/${user.id}/connect-app`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to connect app');
      }

      const data = await response.json();
      
      // Redirect to Composio's hosted authentication
      window.location.href = data.redirect_url;
      
    } catch (error) {
      console.error('Error connecting app:', error);
      alert(error instanceof Error ? error.message : 'Failed to connect app');
    } finally {
      setConnectingApps(prev => {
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
        {/* Header */}
        <header className="border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-64 pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="flex items-center space-x-2 text-gray-700">
                <Bookmark className="w-5 h-5" />
                <span className="font-medium">Featured</span>
              </div>
            </div>
            
            {/* Refresh Cache Button */}
            <button
              onClick={refreshIntegrationsCache}
              disabled={refreshingCache || loading}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${refreshingCache ? 'animate-spin' : ''}`} />
              <span>{refreshingCache ? 'Refreshing...' : 'Refresh Cache'}</span>
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 flex overflow-hidden">
          <div className="flex flex-1">
            {/* Categories Sidebar - Fixed Height */}
            <div className="w-64 bg-gray-50 p-4 flex flex-col">
              <div className="space-y-1 flex-1 overflow-y-auto">
                {categories.map((category, index) => {
                  const Icon = category.icon;
                  return (
                    <button
                      key={index}
                      onClick={() => setSelectedCategory(category.name)}
                      className={`flex items-center space-x-2 w-full px-2 py-1.5 rounded-lg transition-colors text-left text-sm ${
                        selectedCategory === category.name || category.isActive
                          ? 'bg-[#EEEEEE] text-black'
                          : 'text-black hover:bg-gray-100'
                      }`}
                    >
                      {Icon && <Icon className="w-4 h-4 flex-shrink-0" />}
                      <span className="font-medium text-sm">{category.displayName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Apps Grid */}
            <div className="flex-1 p-6 overflow-y-auto">
              {loading && (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading integrations...</p>
                  </div>
                </div>
              )}

              {error && (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">⚠️</div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Error loading integrations</h3>
                  <p className="text-gray-600 mb-6">{error}</p>
                  <button
                    onClick={() => window.location.reload()}
                    className="px-6 py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors"
                  >
                    Try Again
                  </button>
                </div>
              )}

              {!loading && !error && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredApps.map((app) => (
                    <div
                      key={app.id}
                      className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-shadow group"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="w-12 h-12 flex items-center justify-center">
                          {app.logo.startsWith('http') ? (
                            <img 
                              src={app.logo} 
                              alt={app.name}
                              className="w-10 h-10 object-contain rounded-lg"
                              onError={(e) => {
                                // Hide the image and show fallback
                                e.currentTarget.style.display = 'none';
                                const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                                if (fallback) fallback.style.display = 'block';
                              }}
                              onLoad={(e) => {
                                // Hide fallback when image loads successfully
                                const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                                if (fallback) fallback.style.display = 'none';
                              }}
                            />
                          ) : null}
                          <div 
                            className="text-3xl flex items-center justify-center w-10 h-10 bg-gray-100 rounded-lg" 
                            style={{ display: app.logo.startsWith('http') ? 'none' : 'flex' }}
                          >
                            {app.logo.startsWith('http') ? getAppEmoji(app.name) : app.logo}
                          </div>
                        </div>
                        <div className="flex items-center space-x-1">
                          <span className="font-bold text-black">{app.name}</span>
                          <CheckCircle className="w-4 h-4 text-orange-500" />
                        </div>
                      </div>
                      
                      <p className="text-sm text-gray-600 mb-4 line-clamp-2">{app.description}</p>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                          {categories.find(cat => cat.name === app.category)?.displayName || app.category}
                        </span>
                        <button
                          onClick={() => handleConnectApp(app)}
                          disabled={app.isConnected || connectingApps.has(app.id)}
                          className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors flex items-center space-x-2 ${
                            app.isConnected
                              ? 'bg-green-100 text-green-700 cursor-not-allowed'
                              : connectingApps.has(app.id)
                              ? 'bg-gray-400 text-white cursor-not-allowed'
                              : 'bg-black text-white hover:bg-gray-800'
                          }`}
                        >
                          {connectingApps.has(app.id) && <Loader2 className="w-4 h-4 animate-spin" />}
                          <span>
                            {app.isConnected ? 'Connected' : connectingApps.has(app.id) ? 'Connecting...' : 'Enable App'}
                          </span>
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* Empty State */}
                  {filteredApps.length === 0 && (
                    <div className="text-center py-12">
                      <div className="text-6xl mb-4">🔍</div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">No apps found</h3>
                      <p className="text-gray-600 mb-6">
                        Try adjusting your search terms or category filter.
                      </p>
                      <button
                        onClick={() => {
                          setSearchQuery('');
                          setSelectedCategory('All');
                        }}
                        className="px-6 py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors"
                      >
                        Clear Filters
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

    </div>
  );
};

export default MarketplacePage;

