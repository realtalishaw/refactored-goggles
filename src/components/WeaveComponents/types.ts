/**
 * Weave Generative UI Component Types
 * 
 * These types define the schema for AI-generated UI components.
 * The AI selects which component to use and provides the parameters.
 */

export type WeaveComponentType =
  | 'ask_for_time'
  | 'ask_for_email'
  | 'ask_for_text'
  | 'ask_for_choice'
  | 'ask_for_channel'
  | 'ask_for_date'
  | 'ask_for_number'
  | 'ask_for_confirmation'
  | 'ask_for_app_connection'
  | 'display_workflow';

export interface BaseWeaveComponent {
  component: WeaveComponentType;
  id: string; // Unique ID for this component instance
  field: string; // Field name for the data being collected
}

export interface AskForTimeComponent extends BaseWeaveComponent {
  component: 'ask_for_time';
  question: string;
  helpText?: string;
  defaultValue?: string; // e.g., "09:00"
  format: 'time' | 'cron' | 'datetime'; // What format to convert to
  frequency?: 'once' | 'daily' | 'weekly' | 'monthly'; // For cron generation
}

export interface AskForEmailComponent extends BaseWeaveComponent {
  component: 'ask_for_email';
  question: string;
  helpText?: string;
  placeholder?: string;
  validate?: boolean; // Whether to validate email format
}

export interface AskForTextComponent extends BaseWeaveComponent {
  component: 'ask_for_text';
  question: string;
  helpText?: string;
  placeholder?: string;
  multiline?: boolean;
  maxLength?: number;
}

export interface AskForChoiceComponent extends BaseWeaveComponent {
  component: 'ask_for_choice';
  question: string;
  helpText?: string;
  options: Array<{
    label: string;
    value: string;
    description?: string;
  }>;
  multiple?: boolean; // Allow multiple selections
}

export interface AskForChannelComponent extends BaseWeaveComponent {
  component: 'ask_for_channel';
  question: string;
  helpText?: string;
  platform: 'slack' | 'discord' | 'telegram' | 'generic';
  placeholder?: string;
}

export interface AskForDateComponent extends BaseWeaveComponent {
  component: 'ask_for_date';
  question: string;
  helpText?: string;
  format: 'date' | 'datetime' | 'date-range';
  minDate?: string;
  maxDate?: string;
}

export interface AskForNumberComponent extends BaseWeaveComponent {
  component: 'ask_for_number';
  question: string;
  helpText?: string;
  min?: number;
  max?: number;
  step?: number;
  unit?: string; // e.g., "seconds", "items", "$"
}

export interface AskForConfirmationComponent extends BaseWeaveComponent {
  component: 'ask_for_confirmation';
  question: string;
  description?: string;
  confirmText?: string; // e.g., "Yes, continue"
  cancelText?: string; // e.g., "No, cancel"
}

export interface AskForAppConnectionComponent extends BaseWeaveComponent {
  component: 'ask_for_app_connection';
  question: string;
  helpText?: string;
  description?: string; // Additional context about why these apps are needed
  requiredApps?: Array<{
    name: string;
    slug: string;
    logo?: string;
    description?: string;
  }>; // New format: array of apps
  app?: string; // Old format: single app slug
  alreadyConnected?: string[]; // Array of slugs that are already connected
  userId?: string; // Required for API calls (optional for backward compatibility)
  chatId?: number; // Optional chat ID for context
  allowSkip?: boolean; // Whether user can skip and connect later
}

export interface DisplayWorkflowComponent extends BaseWeaveComponent {
  component: 'display_workflow';
  workflowName?: string; // New format: direct property
  workflowDescription?: string;
  workflowStatus?: 'active' | 'draft' | 'paused';
  steps?: Array<{
    id?: string;
    type: 'trigger' | 'action' | 'condition';
    app: string;
    action: string;
    description?: string;
    parameters?: Record<string, any>;
  }>; // New format: direct property
  schedule?: string; // e.g., "Daily at 9:00 AM"
  estimatedTime?: string; // e.g., "~2 minutes"
  additionalInfo?: string; // Any extra context
  requiresApproval?: boolean; // Whether user needs to approve this workflow
  approveButtonText?: string;
  rejectButtonText?: string;
  showContinueButton?: boolean; // Show a simple "Got it" button
  workflow?: { // Old format: workflow object
    name?: string;
    description?: string;
    status?: 'active' | 'draft' | 'paused';
    steps?: Array<{
      id?: string;
      type: 'trigger' | 'action' | 'condition';
      app: string;
      action: string;
      description?: string;
      parameters?: Record<string, any>;
    }>;
    schedule?: string;
    estimatedTime?: string;
    additionalInfo?: string;
    requiresApproval?: boolean;
    approveButtonText?: string;
    rejectButtonText?: string;
    showContinueButton?: boolean;
  };
}

export type WeaveComponentConfig =
  | AskForTimeComponent
  | AskForEmailComponent
  | AskForTextComponent
  | AskForChoiceComponent
  | AskForChannelComponent
  | AskForDateComponent
  | AskForNumberComponent
  | AskForConfirmationComponent
  | AskForAppConnectionComponent
  | DisplayWorkflowComponent;

/**
 * Response format when user submits a component
 */
export interface WeaveComponentResponse {
  _component_response: true;
  component_id: string;
  field: string;
  value: any;
  display_value?: string; // Human-readable version (e.g., "9:30 AM daily" for cron)
}

/**
 * Props passed to all Weave components
 */
export interface WeaveComponentProps<T extends WeaveComponentConfig = WeaveComponentConfig> {
  config: T;
  onSubmit: (response: Omit<WeaveComponentResponse, '_component_response' | 'component_id'>) => void;
  onCancel?: () => void;
}

