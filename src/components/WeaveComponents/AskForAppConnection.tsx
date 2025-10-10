import React, { useState, useEffect } from 'react';
import type { WeaveComponentProps, AskForAppConnectionComponent } from './types';
import { CheckCircle, Loader2, ExternalLink, Lock } from 'lucide-react';
import { useUser } from '@clerk/clerk-react';
import { useParams } from 'react-router-dom';

// Helper function to get app emoji (same as marketplace)
const getAppEmoji = (appName: string): string => {
  const name = appName.toLowerCase();
  if (name.includes('github')) return '🐙';
  if (name.includes('slack')) return '💬';
  if (name.includes('linear')) return '📊';
  if (name.includes('notion')) return '📝';
  if (name.includes('google')) return '🔍';
  if (name.includes('microsoft')) return '🔷';
  if (name.includes('zoom')) return '📹';
  if (name.includes('trello')) return '📋';
  if (name.includes('asana')) return '✅';
  if (name.includes('jira')) return '🎫';
  if (name.includes('discord')) return '🎮';
  if (name.includes('twitter') || name.includes('x.com')) return '🐦';
  if (name.includes('linkedin')) return '💼';
  if (name.includes('facebook')) return '📘';
  if (name.includes('instagram')) return '📷';
  if (name.includes('youtube')) return '📺';
  if (name.includes('spotify')) return '🎵';
  if (name.includes('stripe')) return '💳';
  if (name.includes('paypal')) return '💰';
  if (name.includes('dropbox')) return '📦';
  if (name.includes('onedrive')) return '☁️';
  if (name.includes('airtable')) return '🗃️';
  if (name.includes('zapier')) return '⚡';
  if (name.includes('hubspot')) return '🎯';
  if (name.includes('salesforce')) return '☁️';
  if (name.includes('mailchimp')) return '📧';
  if (name.includes('twilio')) return '📱';
  if (name.includes('aws') || name.includes('amazon')) return '☁️';
  if (name.includes('google drive')) return '💾';
  if (name.includes('google calendar')) return '📅';
  if (name.includes('google sheets')) return '📊';
  if (name.includes('google docs')) return '📄';
  if (name.includes('figma')) return '🎨';
  if (name.includes('canva')) return '🖼️';
  if (name.includes('shopify')) return '🛒';
  if (name.includes('woocommerce')) return '🛍️';
  if (name.includes('wordpress')) return '📝';
  if (name.includes('webflow')) return '🌐';
  if (name.includes('squarespace')) return '⬜';
  if (name.includes('wix')) return '🔲';
  return '🔧'; // Default emoji
};

/**
 * App Connection component for authenticating required apps
 * Handles OAuth flows and app connections within the conversational flow
 */
const AskForAppConnection: React.FC<WeaveComponentProps<AskForAppConnectionComponent>> = ({ config, onSubmit }) => {
  const { user } = useUser();
  const { chatId } = useParams<{ chatId?: string }>();
  const [connectingApps, setConnectingApps] = useState<Set<string>>(new Set());
  const [connectedApps, setConnectedApps] = useState<Set<string>>(new Set(config.alreadyConnected || []));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [availableApps, setAvailableApps] = useState<any[]>([]);

  // Debug config structure
  console.log('AskForAppConnection: Full config received:', JSON.stringify(config, null, 2));
  
  // Validate config
  if (!config) {
    console.error('AskForAppConnection: Config is null/undefined');
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-700">Error: No configuration provided</p>
      </div>
    );
  }
  
  // Handle both old format (single "app" field) and new format (requiredApps array)
  let requiredApps: Array<{name: string, slug: string, logo?: string, description?: string}> = [];
  
  if (Array.isArray(config.requiredApps)) {
    // New format: requiredApps array
    requiredApps = config.requiredApps;
  } else if (config.app) {
    // Old format: single app field - convert to array
    console.log('🔄 Converting single app to requiredApps array:', config.app);
    requiredApps = [{
      name: config.app.charAt(0).toUpperCase() + config.app.slice(1),
      slug: config.app,
      logo: undefined,
      description: undefined
    }];
  } else {
    console.error('AskForAppConnection: No apps specified (missing both requiredApps and app fields)');
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-700">Error: No apps specified for connection</p>
        <p className="text-sm text-red-600 mt-2">Expected either "requiredApps" array or "app" field</p>
      </div>
    );
  }
  
  if (requiredApps.length === 0) {
    console.error('AskForAppConnection: No apps after processing');
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-700">Error: No apps specified</p>
      </div>
    );
  }
  
  console.log('✅ Processed requiredApps:', requiredApps);

  // Load available apps to get logos and check connection status
  useEffect(() => {
    const loadAvailableApps = async () => {
      try {
        const response = await fetch('http://localhost:3001/api/integrations');
        if (response.ok) {
          const data = await response.json();
          setAvailableApps(data.integrations || []);
          console.log('📱 Loaded available apps for logos:', data.integrations?.length || 0);
        }
      } catch (error) {
        console.error('Failed to load available apps:', error);
      }
    };
    
    loadAvailableApps();
  }, []);

  // Load user's connected apps to check current connection status
  useEffect(() => {
    const loadConnectedApps = async () => {
      if (!user?.id) return;
      
      try {
        console.log('🔍 Checking connected apps for user:', user.id);
        const response = await fetch(`http://localhost:3001/api/users/${user.id}/connected-accounts`);
        if (response.ok) {
          const data = await response.json();
          const connectedSlugs = data.connectedAccounts?.map((account: any) => account.toolkit_slug) || [];
          console.log('✅ User has connected apps:', connectedSlugs);
          
          // Update connected apps state
          setConnectedApps(prev => {
            const newSet = new Set(prev);
            connectedSlugs.forEach((slug: string) => newSet.add(slug));
            return newSet;
          });
        }
      } catch (error) {
        console.error('Failed to load connected apps:', error);
      }
    };
    
    loadConnectedApps();
  }, [user?.id]);

  // Check for apps that were just connected (from URL params)
  useEffect(() => {
    const checkForRecentConnection = () => {
      const urlParams = new URLSearchParams(window.location.search);
      const connectedApp = urlParams.get('app_connected');
      
      if (connectedApp) {
        console.log('🎉 App just connected:', connectedApp);
        
        // Add to connected apps
        setConnectedApps(prev => {
          const newSet = new Set(prev);
          newSet.add(connectedApp);
          return newSet;
        });
        
        // Remove from connecting apps
        setConnectingApps(prev => {
          const newSet = new Set(prev);
          newSet.delete(connectedApp);
          return newSet;
        });
        
        // Clean up URL
        urlParams.delete('app_connected');
        const newUrl = `${window.location.pathname}${urlParams.toString() ? '?' + urlParams.toString() : ''}`;
        window.history.replaceState({}, '', newUrl);
        
        console.log('✅ Updated connection state for:', connectedApp);
      }
    };
    
    checkForRecentConnection();
  }, []);

  // Enhance requiredApps with logo data from available apps
  const enhancedRequiredApps = requiredApps.map(app => {
    const availableApp = availableApps.find(a => a.slug === app.slug);
    return {
      ...app,
      logo: availableApp?.logo || app.logo,
      description: availableApp?.description || app.description
    };
  });

  console.log('🎨 Enhanced apps with logos:', enhancedRequiredApps);

  // Check if all required apps are connected
  const allAppsConnected = enhancedRequiredApps.every(app => 
    app && app.slug && connectedApps.has(app.slug)
  );

  const handleConnectApp = async (app: typeof requiredApps[0]) => {
    if (!app || !app.slug) {
      console.error('Invalid app configuration:', app);
      return;
    }
    
    if (connectedApps.has(app.slug)) {
      console.log('App already connected:', app.slug);
      return;
    }
    
    if (connectingApps.has(app.slug)) {
      console.log('App connection in progress:', app.slug);
      return;
    }

    setConnectingApps(prev => new Set(prev).add(app.slug));

    try {
      // Use real user ID from Clerk authentication
      if (!user?.id) {
        console.error('No user ID available for app connection');
        alert('Please sign in to connect apps');
        return;
      }
      
      console.log('🔗 Connecting app with user ID:', user.id);
      
      // Call the connection API with real user ID
      const response = await fetch(`http://localhost:3001/api/users/${user.id}/connect-app`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolkit_slug: app.slug,
          toolkit_name: app.name,
          chat_id: config.chatId || chatId,  // Use config.chatId or current chatId
          redirect_to_chat: true  // Flag to redirect back to chat
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.redirect_url) {
          // Store flag for when user returns
          sessionStorage.setItem('app-just-connected', app.slug);
          // Redirect to OAuth
          window.location.href = data.redirect_url;
        }
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        console.error('Connection failed:', errorData);
        
        if (response.status === 400 && errorData.error?.includes('already connected')) {
          // App is already connected, update state
          console.log('🔄 App already connected, updating state');
          setConnectedApps(prev => new Set(prev).add(app.slug));
          return; // Don't show error for already connected apps
        }
        
        throw new Error(errorData.error || 'Failed to initiate connection');
      }
    } catch (error) {
      console.error('Error connecting app:', error);
      
      // Don't show alert for already connected apps
      const errorMessage = error instanceof Error ? error.message : String(error);
      if (!errorMessage.includes('already connected')) {
        alert(`Failed to connect ${app.name}. Please try again.`);
      }
    } finally {
      setConnectingApps(prev => {
        const newSet = new Set(prev);
        newSet.delete(app.slug);
        return newSet;
      });
    }
  };

  const handleContinue = () => {
    setIsSubmitting(true);
    onSubmit({
      field: config.field,
      value: Array.from(connectedApps),
      display_value: `Connected ${connectedApps.size} of ${enhancedRequiredApps.length} apps`
    });
  };

  const handleSkip = () => {
    if (config.allowSkip) {
      onSubmit({
        field: config.field,
        value: Array.from(connectedApps),
        display_value: 'Skipped app connections'
      });
    }
  };

  // Check for apps that were just connected
  useEffect(() => {
    const justConnected = sessionStorage.getItem('app-just-connected');
    if (justConnected) {
      setConnectedApps(prev => new Set(prev).add(justConnected));
      sessionStorage.removeItem('app-just-connected');
    }
  }, []);

  return (
    <div className="bg-gradient-to-br from-indigo-50 to-blue-50 border border-indigo-200 rounded-xl p-6 my-4 shadow-sm">
      <div className="flex items-start gap-3 mb-4">
        <div className="w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center flex-shrink-0">
          <Lock className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            {config.question}
          </h3>
          {config.helpText && (
            <p className="text-sm text-gray-600 mb-4">{config.helpText}</p>
          )}
          
          {config.description && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-blue-700">{config.description}</p>
            </div>
          )}
        </div>
      </div>

      {/* App Cards */}
      <div className="space-y-3 mb-4">
        {enhancedRequiredApps.map((app) => {
          if (!app || !app.slug) {
            console.warn('Invalid app in requiredApps:', app);
            return null;
          }
          
          const isConnected = connectedApps.has(app.slug);
          const isConnecting = connectingApps.has(app.slug);

          return (
            <div
              key={app.slug}
              className={`bg-white border-2 rounded-lg p-4 transition-all ${
                isConnected
                  ? 'border-green-300 bg-green-50'
                  : 'border-gray-200 hover:border-indigo-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {/* App Logo */}
                  <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    {app.logo && app.logo.startsWith('http') ? (
                      <img 
                        src={app.logo} 
                        alt={app.name} 
                        className="w-8 h-8 object-contain rounded" 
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
                      className="text-2xl flex items-center justify-center w-8 h-8" 
                      style={{ display: app.logo && app.logo.startsWith('http') ? 'none' : 'flex' }}
                    >
                      {app.logo && app.logo.startsWith('http') ? getAppEmoji(app.name) : (app.logo || app.name.charAt(0))}
                    </div>
                  </div>
                  
                  {/* App Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-900">{app.name}</span>
                      {isConnected && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          <CheckCircle className="w-3 h-3" />
                          Connected
                        </span>
                      )}
                    </div>
                    {app.description && (
                      <p className="text-xs text-gray-600 mt-0.5 line-clamp-1">
                        {app.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Connection Button */}
                {!isConnected && (
                  <button
                    onClick={() => handleConnectApp(app)}
                    disabled={isConnecting}
                    className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors flex items-center gap-2 ${
                      isConnecting
                        ? 'bg-gray-400 text-white cursor-not-allowed'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    {isConnecting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      <>
                        Connect
                        <ExternalLink className="w-4 h-4" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Progress Indicator */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
          <span>Connection Progress</span>
          <span className="font-medium">
            {connectedApps.size} of {enhancedRequiredApps.length} connected
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
            style={{
              width: `${(connectedApps.size / enhancedRequiredApps.length) * 100}%`
            }}
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <button
          onClick={handleContinue}
          disabled={!allAppsConnected || isSubmitting}
          className={`flex-1 px-6 py-2.5 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 ${
            allAppsConnected && !isSubmitting
              ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          {isSubmitting ? 'Processing...' : 'Continue'}
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
        
        {config.allowSkip && (
          <button
            onClick={handleSkip}
            disabled={isSubmitting}
            className="px-6 py-2.5 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Skip for Now
          </button>
        )}
      </div>

      {!allAppsConnected && (
        <p className="text-xs text-gray-500 text-center mt-3">
          {config.allowSkip
            ? 'Connect all apps for full functionality, or skip to continue with limited features'
            : 'All apps must be connected to continue'}
        </p>
      )}
    </div>
  );
};

export default AskForAppConnection;

