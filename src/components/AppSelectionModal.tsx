import React, { useState, useEffect } from 'react';
import { X, Search, Check } from 'lucide-react';
import { useUser } from '@clerk/clerk-react';

interface App {
  id: string;
  name: string;
  logo?: string;
  slug: string;
  description?: string;
  isConnected?: boolean;
}

interface AppSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectApps: (apps: App[]) => void;
  selectedApps: App[];
}

const AppSelectionModal: React.FC<AppSelectionModalProps> = ({
  isOpen,
  onClose,
  onSelectApps,
  selectedApps
}) => {
  const { user } = useUser();
  const [searchTerm, setSearchTerm] = useState('');
  const [allApps, setAllApps] = useState<App[]>([]);
  const [connectedAccounts, setConnectedAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load apps data when modal opens
  useEffect(() => {
    if (isOpen) {
      loadApps();
    }
  }, [isOpen]);

  const loadApps = async () => {
    console.log('loadApps called, user:', user);
    
    setLoading(true);
    setError(null);

    try {
      // Load marketplace apps
      const integrationsResponse = await fetch('http://localhost:3001/api/integrations');
      
      if (integrationsResponse.ok) {
        const integrationsData = await integrationsResponse.json();
        if (integrationsData.success && integrationsData.items) {
          const apps: App[] = integrationsData.items.map((integration: any, index: number) => ({
            id: integration.integration_id || integration.slug || `${integration.name}-${index}`, // Fallback to slug or name with index if integration_id is missing
            name: integration.name,
            logo: integration.logo,
            slug: integration.slug,
            description: integration.description,
            isConnected: false
          }));
          setAllApps(apps);

          // Load connected apps after marketplace apps are loaded (only if user is authenticated)
          if (user?.id) {
            try {
              const connectedResponse = await fetch(`http://localhost:3001/api/users/${user.id}/connected-accounts`);
              if (connectedResponse.ok) {
                const connectedData = await connectedResponse.json();
                if (connectedData.connectedAccounts && Array.isArray(connectedData.connectedAccounts)) {
                  setConnectedAccounts(connectedData.connectedAccounts);
                } else {
                  console.log('No connected accounts found or invalid response:', connectedData);
                  setConnectedAccounts([]);
                }
              } else {
                console.log('Failed to fetch connected accounts:', connectedResponse.status);
                setConnectedAccounts([]);
              }
            } catch (connectedError) {
              console.log('Error fetching connected accounts:', connectedError);
              setConnectedAccounts([]);
            }
          } else {
            // User is not authenticated, just show marketplace apps
            console.log('User not authenticated, showing marketplace apps only');
            setConnectedAccounts([]);
          }
        } else {
          console.error('Invalid integrations response:', integrationsData);
          setError('Invalid response from integrations API');
        }
      } else {
        console.error('Failed to fetch integrations:', integrationsResponse.status);
        setError(`Failed to fetch integrations: ${integrationsResponse.status} ${integrationsResponse.statusText}`);
      }
    } catch (err) {
      console.error('Error loading apps:', err);
      setError(`Failed to load apps: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  // Mark marketplace apps as connected if they match connected accounts (same approach as marketplace)
  const allAppsWithConnectionStatus = allApps.map(app => {
    // Check if this app is connected
    const isConnected = connectedAccounts.some(account => 
      account.toolkit_slug === app.slug || account.toolkit_name.toLowerCase() === app.name.toLowerCase()
    );
    
    
    return {
      ...app,
      isConnected
    };
  });

  const filteredApps = allAppsWithConnectionStatus.filter(app =>
    app.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    app.slug.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Sort to show connected apps first
  const sortedApps = filteredApps.sort((a, b) => {
    if (a.isConnected && !b.isConnected) return -1;
    if (!a.isConnected && b.isConnected) return 1;
    return 0;
  });


  const toggleAppSelection = (app: App) => {
    const isSelected = selectedApps.some(selected => selected.id === app.id);
    
    let newSelectedApps;
    
    if (isSelected) {
      newSelectedApps = selectedApps.filter(selected => selected.id !== app.id);
    } else {
      newSelectedApps = [...selectedApps, app];
    }
    
    onSelectApps(newSelectedApps);
  };

  const removeSelectedApp = (appId: string) => {
    const newSelectedApps = selectedApps.filter(app => app.id !== appId);
    onSelectApps(newSelectedApps);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">Select Apps</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* App Selection */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Search */}
          <div className="p-4 border-b">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search apps..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Selected Apps */}
          {selectedApps.length > 0 && (
            <div className="p-4 border-b">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Selected Apps</h3>
              <div className="flex flex-wrap gap-2">
                {selectedApps.map((app) => (
                  <div
                    key={app.id}
                    className="flex items-center space-x-2 bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm"
                  >
                    <span>{app.name}</span>
                    <button
                      onClick={() => removeSelectedApp(app.id)}
                      className="hover:bg-blue-200 rounded-full p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Apps List */}
          <div className="flex-1 overflow-y-auto p-4">
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
                <p className="text-gray-500 mt-2">Loading apps...</p>
              </div>
            ) : error ? (
              <div className="text-center py-8">
                <p className="text-red-500">{error}</p>
                <button
                  onClick={loadApps}
                  className="mt-2 text-blue-500 hover:text-blue-700"
                >
                  Retry
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Apps List */}
                {sortedApps.length > 0 && (
                  <div>
                    <div className="grid grid-cols-2 gap-3">
                      {sortedApps.map((app) => {
                        const isSelected = selectedApps.some(selected => selected.id === app.id);
                        return (
                          <button
                            key={app.id}
                            onClick={() => toggleAppSelection(app)}
                            className={`flex items-center space-x-3 p-3 rounded-lg border transition-colors ${
                              isSelected
                                ? 'border-blue-500 bg-blue-50'
                                : app.isConnected
                                ? 'border-green-500 hover:bg-gray-50'
                                : 'border-gray-200 hover:bg-gray-50'
                            }`}
                          >
                            <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                              {app.logo ? (
                                <img src={app.logo} alt={app.name} className="w-6 h-6 rounded" />
                              ) : (
                                <span className="text-gray-600 font-bold text-sm">
                                  {app.name.charAt(0)}
                                </span>
                              )}
                            </div>
                            <div className="flex-1 text-left">
                              <p className="font-medium text-sm">{app.name}</p>
                              <p className="text-xs text-gray-500">
                                {app.isConnected ? 'Connected' : app.slug}
                              </p>
                            </div>
                            {isSelected && (
                              <Check className="w-4 h-4 text-blue-500 flex-shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {sortedApps.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-gray-500">No apps found matching your search.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onSelectApps(selectedApps);
              onClose();
            }}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default AppSelectionModal;
