import type { App } from '../types';

export interface WorkflowSuggestion {
  suggestion_id: string;
  title: string;
  description: string;
  dsl_parametric: any;
  missing_fields: string[];
  confidence: number;
  apps: string[];
  source: string;
  full_workflow_json: any;
  model_metadata: any;
}

export interface WorkflowResponse {
  suggestions: WorkflowSuggestion[];
}

export interface AppConnectionStatus {
  app: string;
  isConnected: boolean;
  appData?: App;
}

export class WorkflowProcessor {
  private static instance: WorkflowProcessor;
  private connectedAccounts: any[] = [];

  static getInstance(): WorkflowProcessor {
    if (!WorkflowProcessor.instance) {
      WorkflowProcessor.instance = new WorkflowProcessor();
    }
    return WorkflowProcessor.instance;
  }

  // Save workflow JSON locally
  async saveWorkflowLocally(workflowData: WorkflowResponse): Promise<void> {
    try {
      const timestamp = new Date().toISOString();
      const workflowKey = `workflow_${timestamp}`;
      localStorage.setItem(workflowKey, JSON.stringify(workflowData));
      console.log('Workflow saved locally with key:', workflowKey);
    } catch (error) {
      console.error('Error saving workflow locally:', error);
    }
  }

  // Extract apps from workflow response
  extractAppsFromWorkflow(workflowData: WorkflowResponse): string[] {
    const apps = new Set<string>();
    
    if (workflowData.suggestions && workflowData.suggestions.length > 0) {
      workflowData.suggestions.forEach(suggestion => {
        if (suggestion.apps && Array.isArray(suggestion.apps)) {
          suggestion.apps.forEach(app => apps.add(app));
        }
      });
    }
    
    return Array.from(apps);
  }

  // Fetch connected accounts from API
  async fetchConnectedAccounts(userId: string): Promise<any[]> {
    try {
      const response = await fetch(`http://localhost:3001/api/users/${userId}/connected-accounts`);
      if (response.ok) {
        const data = await response.json();
        this.connectedAccounts = data.connectedAccounts || [];
        return this.connectedAccounts;
      }
      return [];
    } catch (error) {
      console.error('Error fetching connected accounts:', error);
      return [];
    }
  }

  // Check if apps are connected
  async checkAppConnections(userId: string, apps: string[]): Promise<AppConnectionStatus[]> {
    // Fetch connected accounts if not already loaded
    if (this.connectedAccounts.length === 0) {
      await this.fetchConnectedAccounts(userId);
    }

    const statuses: AppConnectionStatus[] = [];
    
    for (const appSlug of apps) {
      const isConnected = this.connectedAccounts.some(account => 
        account.toolkit_slug === appSlug || 
        account.toolkit_name.toLowerCase() === appSlug.toLowerCase()
      );
      
      statuses.push({
        app: appSlug,
        isConnected,
        appData: isConnected ? this.getAppDataFromConnectedAccount(appSlug) : undefined
      });
    }
    
    return statuses;
  }

  // Get app data from connected account
  private getAppDataFromConnectedAccount(appSlug: string): App | undefined {
    const account = this.connectedAccounts.find(acc => 
      acc.toolkit_slug === appSlug || 
      acc.toolkit_name.toLowerCase() === appSlug.toLowerCase()
    );
    
    if (account) {
      return {
        id: account.toolkit_slug || appSlug,
        name: account.toolkit_name,
        slug: account.toolkit_slug || appSlug,
        description: `Connected ${account.toolkit_name} account`,
        logo: this.getAppEmoji(account.toolkit_name),
        category: 'Connected Apps',
        isConnected: true
      };
    }
    
    return undefined;
  }

  // Get app emoji for display
  private getAppEmoji(appName: string): string {
    const emojiMap: { [key: string]: string } = {
      'gmail': '📧',
      'slack': '💬',
      'discord': '🎮',
      'whatsapp': '📱',
      'telegram': '✈️',
      'twitter': '🐦',
      'x': '🐦',
      'reddit': '🤖',
      'linkedin': '💼',
      'facebook': '👥',
      'instagram': '📸',
      'youtube': '📺',
      'tiktok': '🎵',
      'spotify': '🎵',
      'google_calendar': '📅',
      'google_drive': '💾',
      'google_photos': '📷',
      'dropbox': '📦',
      'onedrive': '☁️',
      'notion': '📝',
      'todoist': '✅',
      'coinbase': '₿',
      'shopify': '🛒',
      'stripe': '💳',
      'google_maps': '🗺️',
      'google_sheets': '📊',
      'google_docs': '📄',
      'google_slides': '📽️',
      'google_tasks': '📋',
      'excel': '📊',
      'trello': '📋',
      'asana': '📋',
      'ticktick': '⏰',
      'canva': '🎨',
      'pushbullet': '📲',
      'pexels': '📷',
      'tinypng': '🗜️',
      'splitwise': '💰',
      'ynab': '💰',
      'foursquare': '📍',
      'surveymonkey': '📊',
      'listennotes': '🎧',
      'elevenlabs': '🎙️'
    };
    
    const lowerName = appName.toLowerCase();
    return emojiMap[lowerName] || '🔧';
  }

  // Process workflow response and determine next steps
  async processWorkflowResponse(userId: string, workflowData: WorkflowResponse): Promise<{
    needsAppConnection: boolean;
    unconnectedApps: string[];
    connectedApps: string[];
    workflowData: WorkflowResponse;
  }> {
    // Save workflow locally
    await this.saveWorkflowLocally(workflowData);
    
    // Extract apps from workflow
    const apps = this.extractAppsFromWorkflow(workflowData);
    
    // Check app connections
    const connectionStatuses = await this.checkAppConnections(userId, apps);
    
    const unconnectedApps = connectionStatuses
      .filter(status => !status.isConnected)
      .map(status => status.app);
    
    const connectedApps = connectionStatuses
      .filter(status => status.isConnected)
      .map(status => status.app);
    
    return {
      needsAppConnection: unconnectedApps.length > 0,
      unconnectedApps,
      connectedApps,
      workflowData
    };
  }
}

export const workflowProcessor = WorkflowProcessor.getInstance();
