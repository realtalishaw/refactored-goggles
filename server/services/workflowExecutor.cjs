// Use dynamic import for Composio SDK
let Composio;
let composio;

// Use dynamic import for Groq SDK
let Groq;

const {
  createExecution,
  updateExecutionStatus,
  createExecutionStep,
  updateExecutionStepStatus,
  getExecutionStepsByExecutionId
} = require('../../src/database/workflowService.cjs');

const {
  createActivityLog,
  updateActivityLog
} = require('../../src/database/activityLogService.cjs');

// Initialize Composio client dynamically
async function initializeComposio() {
  if (!Composio) {
    const composioModule = await import('@composio/core');
    Composio = composioModule.Composio;
    composio = new Composio({
      apiKey: process.env.COMPOSIO_API_KEY || process.env.VITE_COMPOSIO_API_KEY,
      baseURL: 'https://backend.composio.dev'
    });
  }
  return composio;
}

// Initialize Groq client dynamically
async function initializeGroq() {
  if (!Groq) {
    const groqModule = await import('groq-sdk');
    Groq = groqModule.Groq;
  }
  return new Groq({
    apiKey: process.env.GROQ_API_KEY
  });
}

class WorkflowExecutor {
  /**
   * Execute a workflow
   * @param {object} workflow - Workflow object from database
   * @param {string} userId - User ID (Clerk ID)
   * @param {object} triggerData - Optional trigger data
   * @returns {Promise<object>} Execution result
   */
  async execute(workflow, userId, triggerData = null) {
      console.log('=== STARTING WORKFLOW EXECUTION ===');
      console.log('Workflow ID:', workflow.id);
      console.log('Workflow Title:', workflow.title);
      console.log('User ID:', userId);
      console.log('Workflow JSON type:', typeof workflow.workflow_json);
      console.log('User inputs type:', typeof workflow.user_inputs);
      console.log('User inputs:', workflow.user_inputs);
    
    // Create execution record
    const execution = createExecution({
      workflow_id: workflow.id,
      status: 'running',
      trigger_data: triggerData
    });
    
    console.log('Execution ID:', execution.id);
    
    try {
      // Parse workflow nodes - handle new Weave API structure
      let nodes = [];
      
      const suggestion = workflow.workflow_json.suggestions?.[0];
      if (suggestion?.full_workflow_json?.workflow) {
        const wf = suggestion.full_workflow_json.workflow;
        const triggers = wf.triggers || [];
        const actions = wf.actions || [];
        
        // Convert triggers to node format
        triggers.forEach(trigger => {
          nodes.push({
            id: trigger.id,
            type: 'trigger',
            role: 'Trigger',
            app: trigger.toolkit_slug,
            action: trigger.composio_trigger_slug,
            parameters: {}
          });
        });
        
        // Convert actions to node format
        actions.forEach(action => {
          const parameters = {};
          if (action.required_inputs) {
            action.required_inputs.forEach(input => {
              parameters[input.name] = input.source;
            });
          }
          
          nodes.push({
            id: action.id,
            type: 'action',
            role: 'Action',
            app: action.toolkit_slug,
            action: action.action_name,
            parameters: parameters
          });
        });
      }
      // Fallback to old structure
      else if (workflow.workflow_json.full_workflow_json?.nodes) {
        nodes = workflow.workflow_json.full_workflow_json.nodes;
      } else if (workflow.workflow_json.suggestions?.[0]?.full_workflow_json?.nodes) {
        nodes = workflow.workflow_json.suggestions[0].full_workflow_json.nodes;
      }
      
      if (nodes.length === 0) {
        throw new Error('No workflow nodes found');
      }
      
      console.log('Total steps:', nodes.length);
      
      // Build auth mapping - check all apps are connected
      const { getUserByClerkId } = require('../../src/database/userService.cjs');
      const { getConnectedAccountByUserAndToolkit } = require('../../src/database/connectedAccountService.cjs');
      const user = getUserByClerkId(userId);
      if (!user) {
        throw new Error('User not found');
      }
      
      const authMapping = {};
      const missingApps = [];
      
      for (const node of nodes) {
        const appSlug = node.app;
        if (!appSlug) continue;
        
        // Skip if already checked
        if (authMapping[appSlug]) continue;
        
        // Skip system toolkit (for schedule-based triggers)
        if (appSlug === 'system') continue;
        
        const connectedAccount = getConnectedAccountByUserAndToolkit(user.id, appSlug);
        
        if (!connectedAccount) {
          missingApps.push(appSlug);
        } else {
          authMapping[appSlug] = connectedAccount.composio_account_id;
        }
      }
      
      // If any apps are not connected, fail execution
      if (missingApps.length > 0) {
        throw new Error(`Missing connected accounts for: ${missingApps.join(', ')}`);
      }
      
      console.log('Auth mapping built:', Object.keys(authMapping));
      
      // Execute each step (skip first one if it's a trigger)
      const startIndex = nodes[0].role === 'Trigger' || nodes[0].type === 'trigger' ? 1 : 0;
      let previousStepOutput = triggerData || {};
      
      for (let i = startIndex; i < nodes.length; i++) {
        const node = nodes[i];
        const stepIndex = i;
        
        console.log(`\n--- Executing Step ${stepIndex + 1}/${nodes.length} ---`);
        console.log('App:', node.app);
        console.log('Action:', node.action);
        
        // Create step record
        const step = createExecutionStep({
          execution_id: execution.id,
          step_index: stepIndex,
          step_name: node.name || node.action || `Step ${stepIndex + 1}`,
          app_name: node.app || 'Unknown',
          action_name: node.action || 'Unknown',
          status: 'pending',
          input_data: node.parameters
        });
        
        try {
          // Mark step as running
          updateExecutionStepStatus(step.id, 'running');
          
          // Get connected account ID for this app
          const connectedAccountId = authMapping[node.app];
          
          if (!connectedAccountId && node.app !== 'system') {
            throw new Error(`No connected account found for ${node.app}`);
          }
          
          // Replace {{inputs.x}} placeholders with user-provided values
          const parametersWithInputs = this.replaceInputPlaceholders(node.parameters, workflow.user_inputs || {});
          
          // Merge parameters with previous step output
          const mergedParameters = {
            ...parametersWithInputs,
            ...this.mapPreviousOutput(parametersWithInputs, previousStepOutput)
          };
          
          console.log('Merged Parameters:', JSON.stringify(mergedParameters, null, 2));
          console.log('Connected Account ID:', connectedAccountId);
          
          // Execute tool using Composio SDK (with dynamic parameter mapping)
          const result = await this.executeTool(
            userId,
            node.action,
            mergedParameters,
            connectedAccountId,
            {
              workflow_id: workflow.id,
              execution_id: execution.id,
              step_id: step.id
            }
          );
          
          // Check if the tool execution was actually successful
          const isActuallySuccessful = result && 
            (result.successful === true || 
             (result.successful !== false && !result.error));
          
          console.log('🔍 Workflow step execution result analysis:');
          console.log('  - step:', step.step_name);
          console.log('  - result.successful:', result?.successful);
          console.log('  - result.error:', result?.error);
          console.log('  - isActuallySuccessful:', isActuallySuccessful);
          
          if (isActuallySuccessful) {
            console.log('✅ Step completed successfully');
            console.log('Output:', JSON.stringify(result, null, 2));
            
            // Update step as completed
            updateExecutionStepStatus(step.id, 'completed', result);
            
            // Store output for next step
            previousStepOutput = result;
          } else {
            // Tool execution failed according to response data
            const errorMessage = result.error || 'Tool execution failed according to API response';
            console.error('❌ Step failed (API response indicates failure):', errorMessage);
            console.log('Response:', JSON.stringify(result, null, 2));
            
            // Update step as failed
            updateExecutionStepStatus(step.id, 'failed', result, errorMessage);
            
            // Mark entire execution as failed
            updateExecutionStatus(execution.id, 'failed', errorMessage);
            
            console.log('=== WORKFLOW EXECUTION FAILED ===');
            
            return {
              success: false,
              execution_id: execution.id,
              error: errorMessage,
              completed_steps: stepIndex,
              total_steps: nodes.length - startIndex
            };
          }
          
        } catch (error) {
          console.error('❌ Step failed:', error.message);
          
          // Update step as failed
          updateExecutionStepStatus(step.id, 'failed', null, error.message);
          
          // Mark entire execution as failed
          updateExecutionStatus(execution.id, 'failed', error.message);
          
          console.log('=== WORKFLOW EXECUTION FAILED ===');
          
          return {
            success: false,
            execution_id: execution.id,
            error: error.message,
            completed_steps: stepIndex,
            total_steps: nodes.length - startIndex
          };
        }
      }
      
      // All steps completed successfully
      updateExecutionStatus(execution.id, 'completed');
      
      console.log('=== WORKFLOW EXECUTION COMPLETED ===');
      
      return {
        success: true,
        execution_id: execution.id,
        completed_steps: nodes.length - startIndex,
        total_steps: nodes.length - startIndex
      };
      
    } catch (error) {
      console.error('❌ Workflow execution error:', error);
      updateExecutionStatus(execution.id, 'failed', error.message);
      
      return {
        success: false,
        execution_id: execution.id,
        error: error.message
      };
    }
  }

  /**
   * Execute a single tool using Composio SDK
   * @param {string} userId - User ID
   * @param {string} toolName - Tool/action name
   * @param {object} parameters - Tool parameters
   * @param {string} connectedAccountId - Connected account ID
   * @returns {Promise<object>} Tool execution result
   */
  async executeTool(userId, toolName, parameters, connectedAccountId, context = {}) {
    const startTime = Date.now();
    let activityLogId = null;
    
    try {
      const composioClient = await initializeComposio();
      
      console.log('Executing tool via Composio SDK...');
      console.log('Tool name:', toolName);
      console.log('User ID:', userId);
      console.log('Parameters type:', typeof parameters);
      console.log('Parameters value:', parameters);
      console.log('Connected Account ID:', connectedAccountId);
      
      // Ensure parameters is an object, not a string
      let finalParameters = parameters;
      if (typeof parameters === 'string') {
        try {
          finalParameters = JSON.parse(parameters);
          console.log('Parsed parameters from string:', finalParameters);
        } catch (e) {
          console.error('Failed to parse parameters string:', e);
          throw new Error('Parameters must be an object, not a string');
        }
      }
      
      // Dynamically map parameters to the correct schema
      const mappedParameters = await this.fixParameterNames(toolName, finalParameters, composioClient);
      
      console.log('🔧 Executing tool:', toolName);
      console.log('🔧 Mapped parameters:', JSON.stringify(mappedParameters, null, 2));
      console.log('🔧 Mapped parameters type:', typeof mappedParameters);
      
      // Ensure mappedParameters is an object
      if (typeof mappedParameters !== 'object' || mappedParameters === null) {
        throw new Error(`Mapped parameters must be an object, got ${typeof mappedParameters}`);
      }
      
      // Get database user ID from Clerk ID
      const { getUserByClerkId } = require('../../src/database/userService.cjs');
      const user = getUserByClerkId(userId);
      if (!user) {
        throw new Error('User not found for activity logging');
      }

      console.log('🔍 User for activity logging:', user);
      console.log('🔍 User ID type:', typeof user.id, 'Value:', user.id);
      
      // Ensure user_id is a valid integer
      const userIdForLog = typeof user.id === 'number' ? user.id : parseInt(user.id);
      if (isNaN(userIdForLog)) {
        throw new Error(`Invalid user ID for activity logging: ${user.id} (type: ${typeof user.id})`);
      }
      console.log('🔍 Final user ID for log:', userIdForLog, 'Type:', typeof userIdForLog);

      // Create activity log entry
      const logData = {
        user_id: userIdForLog,
        log_type: 'tool_execution',
        status: 'running',
        toolkit_slug: this.extractToolkitSlug(toolName),
        action_name: toolName,
        display_name: this.getDisplayName(toolName),
        connection_id: connectedAccountId,
        session_id: `user_${userId.substring(0, 8)}`,
        input_payload: mappedParameters,
        workflow_id: context.workflow_id || null,
        execution_id: context.execution_id || null,
        step_id: context.step_id || null,
        language_sdk: 'COMPOSIO-V3-NODE-SDK'
      };
      
      const activityLog = createActivityLog(logData);
      activityLogId = activityLog.id;
      
      // Use the correct Composio SDK format with 'arguments' object
      const result = await composioClient.tools.execute(toolName, {
        userId,
        arguments: mappedParameters,
        connectedAccountId
      });
      
      const duration = Date.now() - startTime;
      
      // Check if the operation was actually successful based on the response
      const isActuallySuccessful = result && 
        (result.successful === true || 
         (result.successful !== false && !result.error));
      
      console.log('🔍 Tool execution result analysis:');
      console.log('  - result.successful:', result?.successful);
      console.log('  - result.error:', result?.error);
      console.log('  - isActuallySuccessful:', isActuallySuccessful);
      
      if (isActuallySuccessful) {
        // Update activity log with success
        updateActivityLog(activityLogId, {
          status: 'success',
          duration_ms: duration,
          output_payload: result,
          version: result.version || null,
          auth_refresh_required: result.auth_refresh_required || false
        });
      } else {
        // Update activity log with failure based on response data
        updateActivityLog(activityLogId, {
          status: 'failed',
          duration_ms: duration,
          output_payload: result,
          error_message: result.error || 'Operation failed according to API response'
        });
      }
      
      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      
      console.error('Tool execution error:', error);
      
      // Update activity log with failure
      if (activityLogId) {
        updateActivityLog(activityLogId, {
          status: 'failed',
          duration_ms: duration,
          error_message: error.message
        });
      }
      
      throw new Error(`Tool execution failed: ${error.message}`);
    }
  }

  /**
   * Extract toolkit slug from action name
   * @param {string} actionName - Action name like "GOOGLECALENDAR_CREATE_EVENT"
   * @returns {string} Toolkit slug like "googlecalendar"
   */
  extractToolkitSlug(actionName) {
    if (!actionName) return null;
    
    // Extract the toolkit part (everything before the last underscore)
    const parts = actionName.split('_');
    if (parts.length < 2) return null;
    
    const toolkitPart = parts.slice(0, -1).join('_');
    return toolkitPart.toLowerCase();
  }

  /**
   * Get display name for action
   * @param {string} actionName - Action name like "GOOGLECALENDAR_CREATE_EVENT"
   * @returns {string} Display name like "Create Calendar Event"
   */
  getDisplayName(actionName) {
    if (!actionName) return null;
    
    // Remove toolkit prefix and convert to readable format
    const parts = actionName.split('_');
    if (parts.length < 2) return actionName;
    
    const actionParts = parts.slice(-1);
    const actionName_readable = actionParts[0]
      .toLowerCase()
      .replace(/([A-Z])/g, ' $1')
      .trim()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
    
    return actionName_readable;
  }

  /**
   * Replace {{inputs.x}} placeholders with user-provided values
   * @param {object} parameters - Current step parameters with {{inputs.x}} placeholders
   * @param {object} userInputs - User-provided input values
   * @returns {object} Parameters with inputs replaced
   */
  replaceInputPlaceholders(parameters, userInputs) {
    const replaced = {};
    
    for (const [key, value] of Object.entries(parameters || {})) {
      if (typeof value === 'string' && value.includes('{{inputs.')) {
        // Extract input variable name from {{inputs.variable}}
        const match = value.match(/\{\{inputs\.([^}]+)\}\}/);
        if (match) {
          const inputName = match[1].trim();
          // Replace with user-provided value
          if (userInputs[`inputs.${inputName}`] !== undefined) {
            replaced[key] = userInputs[`inputs.${inputName}`];
          } else {
            // Keep original if no user input found
            replaced[key] = value;
          }
        } else {
          replaced[key] = value;
        }
      } else {
        replaced[key] = value;
      }
    }
    
    return replaced;
  }

  /**
   * Get tool schema from Weave API
   * @param {string} actionName - Tool action name
   * @returns {Promise<object>} Tool schema
   * @throws {Error} If schema cannot be fetched
   */
  async getToolSchemaFromWeave(actionName) {
    console.log('🔍 Fetching tool schema from Weave API:', actionName);
    
    const response = await fetch(`https://api2.weave.cloud/catalog/tools/${actionName}`);
    
    if (!response.ok) {
      throw new Error(`Weave API returned ${response.status} for ${actionName}`);
    }
    
    const toolData = await response.json();
    
    if (!toolData || !toolData.input_schema || !toolData.input_schema.properties) {
      throw new Error(`Invalid schema structure for ${actionName}`);
    }
    
    console.log('✅ Got tool schema from Weave API');
    console.log('🔍 Schema properties:', Object.keys(toolData.input_schema.properties));
    return toolData.input_schema;
  }

  /**
   * Dynamically map parameters to the correct schema for the tool
   * @param {string} actionName - The action/tool name
   * @param {object} parameters - Current parameters
   * @param {object} composioClient - Composio client instance
   * @returns {Promise<object>} Parameters with correct schema
   */
  async fixParameterNames(actionName, parameters, composioClient) {
    try {
      // Get the tool schema from Weave API
      console.log('🔍 Getting tool schema for:', actionName);
      
      const toolSchema = await this.getToolSchemaFromWeave(actionName);
      
      if (toolSchema && toolSchema.properties) {
        const schemaProperties = toolSchema.properties;
        console.log('🔍 Tool schema properties:', Object.keys(schemaProperties));
        
        // Map parameters to match the schema
        const mappedParameters = {};
        
        for (const [key, value] of Object.entries(parameters)) {
          // Check if the parameter name exists in the schema
          if (schemaProperties[key]) {
            mappedParameters[key] = value;
          } else {
            // Try to find a similar parameter name (case-insensitive, partial match)
            const schemaKey = this.findSimilarParameter(key, Object.keys(schemaProperties));
            if (schemaKey) {
              console.log(`🔍 Mapped ${key} -> ${schemaKey}`);
              mappedParameters[schemaKey] = value;
            } else {
              // Keep original if no mapping found
              console.log(`⚠️ No mapping found for parameter: ${key}`);
              mappedParameters[key] = value;
            }
          }
        }
        
        // Use Groq to intelligently transform parameter values with schema context
        const transformedParameters = await this.transformParameterValues(mappedParameters, actionName, schemaProperties);
        
        return transformedParameters;
      } else {
        throw new Error(`Could not get tool schema from Weave API for ${actionName}`);
      }
    } catch (error) {
      console.error('❌ Error in parameter mapping:', error.message);
      throw error;
    }
  }

  /**
   * Use Groq to intelligently transform parameter values
   * @param {object} parameters - Parameters to transform
   * @param {string} toolName - Tool name for context
   * @param {object|null} schemaProperties - Tool schema properties (if available)
   * @returns {Promise<object>} Transformed parameters
   */
  async transformParameterValues(parameters, toolName, schemaProperties = null) {
    try {
      const groq = await initializeGroq();
      
      // Build the prompt with schema context if available
      let schemaContext = '';
      if (schemaProperties) {
        schemaContext = `\nTool Schema:
${JSON.stringify(schemaProperties, null, 2)}

Use the schema to understand the expected types and formats for each parameter.
`;
      }
      
      // Create a prompt for Groq to transform parameters
      const prompt = `You are a parameter transformation assistant. I need you to transform parameter values for the ${toolName} tool.
${schemaContext}
Current Parameters:
${JSON.stringify(parameters, null, 2)}

Instructions:
1. Transform parameter values to match their expected types based on the schema
2. For date/time fields (datetime, start_datetime, end_datetime), convert to ISO format (YYYY-MM-DDTHH:MM:SS)
3. Remove trailing spaces from all string values
4. For numeric fields, convert string numbers to actual numbers
5. For boolean fields, convert string booleans to actual booleans
6. Keep values that are already in correct format unchanged
7. Use today's date (2025-10-08) when converting times to ISO format

Return ONLY a valid JSON object with the transformed parameters. Do not include any explanations, markdown formatting, or additional text.

Example transformations:
- "10:00am " → "2025-10-08T10:00:00"
- "11:00pm" → "2025-10-08T23:00:00"
- "123" → 123 (if schema expects number)
- "true" → true (if schema expects boolean)

Transformed parameters:`;

      const response = await groq.chat.completions.create({
        messages: [
          {
            role: "user",
            content: prompt
          }
        ],
        model: "openai/gpt-oss-20b",
        temperature: 0.1,
        max_completion_tokens: 1024
      });

      const transformedJson = response.choices[0]?.message?.content?.trim();
      
      if (!transformedJson) {
        throw new Error('Groq returned empty response for parameter transformation');
      }
      
      const transformed = JSON.parse(transformedJson);
      
      // Ensure the transformed result is an object
      if (typeof transformed !== 'object' || transformed === null || Array.isArray(transformed)) {
        console.error('❌ Groq returned non-object:', typeof transformed, transformed);
        throw new Error(`Groq transformation must return an object, got ${typeof transformed}`);
      }
      
      console.log('🤖 Groq transformed parameters:', JSON.stringify(transformed, null, 2));
      return transformed;
    } catch (error) {
      console.error('❌ Error transforming parameters with Groq:', error.message);
      throw new Error(`Parameter transformation failed: ${error.message}`);
    }
  }

  /**
   * Find similar parameter name in schema properties
   * @param {string} paramName - Parameter name to find
   * @param {string[]} schemaKeys - Available schema keys
   * @returns {string|null} Similar parameter name or null
   */
  findSimilarParameter(paramName, schemaKeys) {
    const lowerParamName = paramName.toLowerCase();
    
    // Try exact match first
    for (const schemaKey of schemaKeys) {
      if (schemaKey.toLowerCase() === lowerParamName) {
        return schemaKey;
      }
    }
    
    // Try partial matches
    for (const schemaKey of schemaKeys) {
      const lowerSchemaKey = schemaKey.toLowerCase();
      
      // Check for common mappings
      if (lowerParamName.includes('time') && lowerSchemaKey.includes('datetime')) {
        return schemaKey;
      }
      if (lowerParamName.includes('title') && lowerSchemaKey.includes('summary')) {
        return schemaKey;
      }
      if (lowerParamName.includes('name') && lowerSchemaKey.includes('title')) {
        return schemaKey;
      }
      if (lowerParamName.includes('id') && lowerSchemaKey.includes('id')) {
        return schemaKey;
      }
    }
    
    return null;
  }

  /**
   * Map previous step output to current step parameters
   * Handles variable substitution like {{step_1.email}} -> actual email value
   * @param {object} parameters - Current step parameters
   * @param {object} previousOutput - Previous step output
   * @returns {object} Mapped parameters
   */
  mapPreviousOutput(parameters, previousOutput) {
    const mapped = {};
    
    // Simple implementation - just use previous output values if referenced
    for (const [key, value] of Object.entries(parameters || {})) {
      if (typeof value === 'string' && value.includes('{{') && value.includes('}}')) {
        // Extract variable name from {{variable}}
        const match = value.match(/\{\{([^}]+)\}\}/);
        if (match) {
          const varName = match[1].trim();
          // Try to find value in previous output
          const outputValue = this.getNestedValue(previousOutput, varName);
          if (outputValue !== undefined) {
            mapped[key] = outputValue;
          }
        }
      }
    }
    
    return mapped;
  }

  /**
   * Get nested value from object using dot notation
   * @param {object} obj - Object to search
   * @param {string} path - Path like "step_1.email" or "data.items[0].name"
   * @returns {any} Value at path or undefined
   */
  getNestedValue(obj, path) {
    // Simple implementation for dot notation
    const parts = path.split('.');
    let current = obj;
    
    for (const part of parts) {
      if (current === undefined || current === null) {
        return undefined;
      }
      current = current[part];
    }
    
    return current;
  }

  /**
   * Get execution status with all steps
   * @param {number} executionId - Execution ID
   * @returns {object} Execution details with steps
   */
  getExecutionDetails(executionId) {
    const steps = getExecutionStepsByExecutionId(executionId);
    return {
      execution_id: executionId,
      steps: steps
    };
  }
}

// Export singleton instance
const workflowExecutor = new WorkflowExecutor();

module.exports = { workflowExecutor };
