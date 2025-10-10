export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
}

export interface App {
  id: string;
  name: string;
  description: string;
  logo: string;
  category: string;
  isConnected: boolean;
  needsReauth?: boolean;
  marketplaceId?: string; // Internal marketplace ID
  slug?: string; // Composio toolkit slug
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  lastRun?: Date;
  apps: string[];
  createdAt: Date;
}

export interface ActivityLog {
  id: string;
  description: string;
  apps: string[];
  status: 'success' | 'failed' | 'pending' | 'needs_action';
  timestamp: Date;
  details?: string;
}

export interface ReasoningToken {
  text: string;
  channel: string;
}

export interface ToolCall {
  id: string;
  type: string;
  function: {
    name: string;
    arguments: string;
  };
}

export interface ExecutedTool {
  name: string;
  index: number;
  type: string;
  result?: any;
  error?: string;
}

export interface ChatMessage {
  id: string;
  type: 'user' | 'agent';
  content: string;
  timestamp: Date;
  status?: 'pending' | 'running' | 'complete' | 'error';
  files?: {
    name: string;
    size: number;
    type: string;
  }[];
  // Reasoning and tool calls
  reasoning?: ReasoningToken[];
  tool_calls?: ToolCall[];
  executed_tools?: ExecutedTool[];
  // Weave UI Components
  weaveComponents?: Array<any>; // WeaveComponentConfig from WeaveComponents
  contentWithoutComponents?: string; // Content with weave-code blocks stripped
}


export interface ConnectedAccount {
  id: number;
  user_id: number;
  composio_account_id: string;
  toolkit_slug: string;
  toolkit_name: string;
  auth_config_id: string;
  status: 'active' | 'inactive' | 'error';
  created_at: string;
  updated_at: string;
}

export interface AuthConfig {
  id: number;
  composio_auth_config_id: string;
  toolkit_slug: string;
  toolkit_name: string;
  auth_scheme: string;
  is_composio_managed: boolean;
  created_at: string;
  updated_at: string;
}

export interface ComposioIntegration {
  id: string;
  name: string;
  description: string;
  logo: string;
  category: string;
  slug: string;
  isConnected?: boolean;
}

