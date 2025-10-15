/**
 * Weave Generative UI Component Registry
 * 
 * This file exports all available components and provides utilities
 * for parsing and rendering AI-generated UI components.
 */

import React from 'react';
import AskForTime from './AskForTime';
import AskForEmail from './AskForEmail';
import AskForText from './AskForText';
import AskForChoice from './AskForChoice';
import AskForChannel from './AskForChannel';
import AskForNumber from './AskForNumber';
import AskForConfirmation from './AskForConfirmation';
import AskForAppConnection from './AskForAppConnection';
import DisplayWorkflow from './DisplayWorkflow';

import type { WeaveComponentConfig, WeaveComponentType } from './types';

/**
 * Component Registry - Maps component types to React components
 */
export const WEAVE_COMPONENT_REGISTRY = {
  ask_for_time: AskForTime,
  ask_for_email: AskForEmail,
  ask_for_text: AskForText,
  ask_for_choice: AskForChoice,
  ask_for_channel: AskForChannel,
  ask_for_number: AskForNumber,
  ask_for_confirmation: AskForConfirmation,
  ask_for_app_connection: AskForAppConnection,
  display_workflow: DisplayWorkflow,
} as const;

/**
 * Parse weave-code blocks from AI response
 * Extracts JSON component configurations from special markup
 * 
 * @param content - The AI's response text
 * @returns Array of parsed component configs
 */
export function parseWeaveComponents(content: string): WeaveComponentConfig[] {
  const components: WeaveComponentConfig[] = [];
  
  console.log('🔍 Parsing weave components from content:', content.substring(0, 500) + '...');
  
  // Match <weave-code>...</weave-code> blocks
  const regex = /<weave-code>\s*([\s\S]*?)\s*<\/weave-code>/g;
  let match;
  
  while ((match = regex.exec(content)) !== null) {
    console.log('📦 Found weave-code block:', match[1].substring(0, 200) + '...');
    
    try {
      const jsonStr = match[1].trim();
      const parsed = JSON.parse(jsonStr);
      
      console.log('✅ Parsed weave component:', {
        component: parsed.component,
        field: parsed.field,
        hasRequiredApps: !!parsed.requiredApps,
        requiredAppsType: typeof parsed.requiredApps,
        requiredAppsLength: Array.isArray(parsed.requiredApps) ? parsed.requiredApps.length : 'N/A'
      });
      
      // Validate that it has required fields
      if (parsed.component && parsed.field) {
        // Generate unique ID if not provided
        if (!parsed.id) {
          parsed.id = `weave_${parsed.component}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }
        components.push(parsed as WeaveComponentConfig);
      } else {
        console.warn('❌ Invalid weave component config (missing component or field):', parsed);
      }
    } catch (error) {
      console.error('❌ Failed to parse weave-code block:', error, match[1]);
    }
  }
  
  console.log(`🎯 Total components parsed: ${components.length}`);
  return components;
}

/**
 * Remove weave-code blocks from content
 * Useful for rendering the text without the component markup
 * 
 * @param content - The AI's response text
 * @returns Content with weave-code blocks removed
 */
export function stripWeaveComponents(content: string): string {
  return content.replace(/<weave-code>[\s\S]*?<\/weave-code>/g, '').trim();
}

/**
 * Check if content contains weave components
 * 
 * @param content - The AI's response text
 * @returns True if content has weave-code blocks
 */
export function hasWeaveComponents(content: string): boolean {
  return /<weave-code>[\s\S]*?<\/weave-code>/.test(content);
}

/**
 * Get component by type
 * 
 * @param type - The component type
 * @returns React component or undefined
 */
export function getWeaveComponent(type: WeaveComponentType) {
  return WEAVE_COMPONENT_REGISTRY[type];
}

/**
 * Format component response for sending back to AI
 * Converts the response into a format the AI can understand
 * 
 * @param field - Field name
 * @param value - The value provided by user
 * @param displayValue - Human-readable version (optional)
 * @returns Formatted string to send to AI
 */
export function formatComponentResponse(
  field: string,
  value: any,
  displayValue?: string
): string {
  const response = {
    _component_response: true,
    field,
    value,
    display_value: displayValue || value,
  };
  return JSON.stringify(response, null, 2);
}

// Re-export types
export * from './types';

