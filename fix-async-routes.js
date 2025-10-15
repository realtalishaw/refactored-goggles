#!/usr/bin/env node

/**
 * Script to automatically add 'await' to service function calls in route files
 * and ensure route handlers are async
 */

const fs = require('fs');
const path = require('path');

// List of service functions that should be awaited
const serviceFunctions = [
  // User service
  'createUser', 'getUserById', 'getUserByClerkId', 'updateUser', 'deleteUser', 'getAllUsers', 'userExists',
  
  // Connected Account service
  'createConnectedAccount', 'getConnectedAccountById', 'getConnectedAccountsByUserId',
  'getConnectedAccountByComposioId', 'getConnectedAccountByUserAndToolkit',
  'updateConnectedAccountStatus', 'deleteConnectedAccount', 'deleteConnectedAccountByComposioId',
  
  // Auth Config service
  'createAuthConfig', 'getAuthConfigById', 'getAuthConfigByComposioId', 
  'getAuthConfigByToolkitSlug', 'getAllAuthConfigs', 'updateAuthConfig', 'deleteAuthConfig',
  
  // Chat service
  'createChat', 'getChatById', 'getChatsByUserId', 'updateChatName', 'deleteChat',
  'createChatMessage', 'getChatMessageById', 'getChatMessagesByChatId',
  'updateMessageStatus', 'updateMessageContent', 'getRecentChatsWithMessageCount',
  
  // Workflow service
  'createWorkflow', 'getWorkflowById', 'getWorkflowsByUserId', 'updateWorkflowStatus',
  'updateWorkflowTriggerId', 'updateWorkflowData', 'updateWorkflowInputs', 'deleteWorkflow',
  'createExecution', 'getExecutionById', 'getExecutionsByWorkflowId', 'updateExecutionStatus',
  'createExecutionStep', 'getExecutionStepById', 'getExecutionStepsByExecutionId',
  'updateExecutionStepStatus', 'getWorkflowWithLatestExecution', 'getWorkflowsWithLatestExecutions',
  
  // Activity Log service
  'createActivityLog', 'getActivityLogById', 'getActivityLogsByUserId', 
  'updateActivityLog', 'getActivityLogStats',
  
  // Feedback service
  'createFeedback', 'getFeedbackByChatId', 'getAllFeedback', 'getFeedbackStats', 'deleteFeedback'
];

// Create regex pattern for matching service calls
const createServiceCallPattern = (funcName) => {
  return new RegExp(
    `(\\s+)(const|let|var)\\s+(\\w+)\\s*=\\s*(?!await\\s+)${funcName}\\(`,
    'g'
  );
};

// Process a single file
function processFile(filePath) {
  console.log(`\nProcessing: ${filePath}`);
  
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;
  let changes = 0;
  
  // Add await to service function calls
  serviceFunctions.forEach(funcName => {
    const pattern = createServiceCallPattern(funcName);
    const before = content;
    content = content.replace(pattern, (match, indent, varType, varName) => {
      changes++;
      return `${indent}${varType} ${varName} = await ${funcName}(`;
    });
    if (content !== before) {
      console.log(`  ✓ Added await to ${funcName} calls`);
      modified = true;
    }
  });
  
  // Also handle service calls without variable assignment (just function calls)
  serviceFunctions.forEach(funcName => {
    const simplePattern = new RegExp(`(\\s+)(?!await\\s+)${funcName}\\(`, 'g');
    const before = content;
    content = content.replace(simplePattern, (match, indent, ...args) => {
      // Don't match if this is part of a comment or require statement
      const lineStart = content.lastIndexOf('\n', args[args.length - 1]) + 1;
      const line = content.substring(lineStart, args[args.length - 1] + match.length);
      
      if (line.trim().startsWith('//') || line.includes('require(')) {
        return match;
      }
      
      changes++;
      return `${indent}await ${funcName}(`;
    });
    if (content !== before) {
      modified = true;
    }
  });
  
  // Ensure route handlers are async
  const routeHandlerPattern = /router\.(get|post|put|patch|delete)\(['"`][^'"` ]+['"`],\s*(?!async\s*)\(req,\s*res/g;
  const beforeAsync = content;
  content = content.replace(routeHandlerPattern, (match) => {
    return match.replace('(req, res', 'async (req, res');
  });
  if (content !== beforeAsync) {
    console.log(`  ✓ Made route handlers async`);
    modified = true;
  }
  
  // Replace user.id with user._id (MongoDB uses _id)
  const userIdPattern = /\b(user|existingUser|newUser|updatedUser)\.id\b/g;
  const beforeId = content;
  content = content.replace(userIdPattern, '$1._id');
  if (content !== beforeId) {
    console.log(`  ✓ Updated user.id to user._id`);
    modified = true;
  }
  
  if (modified) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`  ✅ Updated ${filePath} (${changes} changes)`);
    return true;
  } else {
    console.log(`  ℹ️  No changes needed`);
    return false;
  }
}

// Main execution
const routesDir = path.join(__dirname, 'server', 'routes');
const filesToProcess = [
  'auth.cjs',
  'chats.cjs',
  'workflows.cjs',
  'activityLogs.cjs',
  'feedback.cjs',
  'connectedAccounts.cjs'
];

console.log('🔧 Fixing async/await in route files...\n');
console.log('=' .repeat(60));

let totalFilesModified = 0;
filesToProcess.forEach(fileName => {
  const filePath = path.join(routesDir, fileName);
  if (fs.existsSync(filePath)) {
    if (processFile(filePath)) {
      totalFilesModified++;
    }
  } else {
    console.log(`⚠️  File not found: ${filePath}`);
  }
});

console.log('\n' + '='.repeat(60));
console.log(`\n✅ Done! Modified ${totalFilesModified} files.`);
console.log('\n💡 Next steps:');
console.log('  1. Review the changes');
console.log('  2. Fix MongoDB connection string in .env.local');
console.log('  3. Run: node src/database/migrate-to-mongo.cjs');
console.log('  4. Test the application\n');

