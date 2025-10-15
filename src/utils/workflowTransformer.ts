import type { WorkflowSuggestion } from '../services/workflowProcessor';

export interface WorkflowStep {
  id: string;
  role: string;
  app: string;
  icon: string;
  detail: string;
}

export interface MissingField {
  path: string;
  prompt: string;
  type: string;
  required: boolean;
  placeholder: string;
}

export interface WorkflowVisualizerData {
  suggestionId: string;
  title: string;
  description: string;
  steps: WorkflowStep[];
  channel: string;
  missing: MissingField[];
}

// Icon mapping for different apps
const appIconMap: { [key: string]: string } = {
  'gmail': 'mail',
  'slack': 'message-square',
  'discord': 'message-circle',
  'whatsapp': 'phone',
  'telegram': 'send',
  'twitter': 'twitter',
  'x': 'twitter',
  'reddit': 'message-circle',
  'linkedin': 'linkedin',
  'facebook': 'facebook',
  'instagram': 'instagram',
  'youtube': 'youtube',
  'tiktok': 'music',
  'spotify': 'music',
  'google_calendar': 'calendar',
  'google_drive': 'hard-drive',
  'google_photos': 'image',
  'dropbox': 'box',
  'onedrive': 'cloud',
  'notion': 'file-text',
  'todoist': 'check-square',
  'trello': 'trello',
  'asana': 'list',
  'excel': 'table',
  'google_sheets': 'table',
  'google_docs': 'file-text',
};

// Get icon name for app
function getAppIcon(appName: string): string {
  const lowerName = appName.toLowerCase().replace(/\s+/g, '_');
  return appIconMap[lowerName] || 'square';
}

// Extract channel from workflow
function extractChannel(workflow: any): string {
  // Try to find channel in the workflow DSL
  try {
    if (workflow.full_workflow_json?.nodes) {
      const slackNode = workflow.full_workflow_json.nodes.find((node: any) => 
        node.app?.toLowerCase().includes('slack')
      );
      if (slackNode?.parameters?.channel) {
        return slackNode.parameters.channel;
      }
    }
  } catch (error) {
    console.log('Could not extract channel:', error);
  }
  return '#general';
}

// Parse missing fields from workflow
function parseMissingFields(workflow: WorkflowSuggestion): MissingField[] {
  const missing: MissingField[] = [];
  
  if (workflow.missing_fields && Array.isArray(workflow.missing_fields)) {
    workflow.missing_fields.forEach((field: any) => {
      // Handle both string and object formats
      if (typeof field === 'string') {
        missing.push({
          path: `inputs.${field}`,
          prompt: `What value should be used for ${field}?`,
          type: 'string',
          required: true,
          placeholder: `Enter ${field}...`
        });
      } else if (typeof field === 'object') {
        missing.push({
          path: field.path || `inputs.${field.name || 'field'}`,
          prompt: field.prompt || field.label || `What value should be used for ${field.name}?`,
          type: field.type || 'string',
          required: field.required !== undefined ? field.required : true,
          placeholder: field.placeholder || `Enter value...`
        });
      }
    });
  }
  
  // If no missing fields, add at least one placeholder
  if (missing.length === 0) {
    missing.push({
      path: 'inputs.confirm',
      prompt: 'Ready to create this workflow?',
      type: 'boolean',
      required: false,
      placeholder: 'Confirm to proceed'
    });
  }
  
  return missing;
}

// Extract steps from workflow
function extractSteps(workflow: WorkflowSuggestion): WorkflowStep[] {
  const steps: WorkflowStep[] = [];
  
  try {
    // Try to extract from full_workflow_json
    if (workflow.full_workflow_json?.nodes) {
      workflow.full_workflow_json.nodes.forEach((node: any, index: number) => {
        const appName = node.app || workflow.apps[index] || 'Unknown';
        const actionName = node.action || node.name || 'Action';
        
        steps.push({
          id: node.id || `step_${index}`,
          role: index === 0 ? 'Trigger' : 'Action',
          app: appName.charAt(0).toUpperCase() + appName.slice(1),
          icon: getAppIcon(appName),
          detail: actionName
        });
      });
    } else if (workflow.apps && workflow.apps.length > 0) {
      // Fallback: use apps array
      workflow.apps.forEach((app: string, index: number) => {
        steps.push({
          id: `step_${index}`,
          role: index === 0 ? 'Trigger' : 'Action',
          app: app.charAt(0).toUpperCase() + app.slice(1),
          icon: getAppIcon(app),
          detail: index === 0 ? 'When triggered' : 'Perform action'
        });
      });
    }
  } catch (error) {
    console.error('Error extracting steps:', error);
  }
  
  // If no steps extracted, create default
  if (steps.length === 0) {
    steps.push(
      {
        id: 'trigger',
        role: 'Trigger',
        app: 'App',
        icon: 'zap',
        detail: 'When something happens'
      },
      {
        id: 'action',
        role: 'Action',
        app: 'App',
        icon: 'play',
        detail: 'Do something'
      }
    );
  }
  
  return steps;
}

/**
 * Transform workflow API response to visualizer format
 */
export function transformWorkflowToVisualizerData(
  workflowResponse: any
): WorkflowVisualizerData | null {
  try {
    // Extract first suggestion
    const workflow = workflowResponse.suggestions?.[0];
    if (!workflow) {
      console.error('No workflow suggestions found');
      return null;
    }
    
    return {
      suggestionId: workflow.suggestion_id || 'unknown',
      title: workflow.title || 'Untitled Workflow',
      description: workflow.description || 'No description available',
      steps: extractSteps(workflow),
      channel: extractChannel(workflow),
      missing: parseMissingFields(workflow)
    };
  } catch (error) {
    console.error('Error transforming workflow:', error);
    return null;
  }
}


