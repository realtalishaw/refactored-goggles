const Database = require('better-sqlite3');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: '.env.local' });

// Import models
const User = require('./models/User.cjs');
const ConnectedAccount = require('./models/ConnectedAccount.cjs');
const AuthConfig = require('./models/AuthConfig.cjs');
const Chat = require('./models/Chat.cjs');
const ChatMessage = require('./models/ChatMessage.cjs');
const Integration = require('./models/Integration.cjs');
const Workflow = require('./models/Workflow.cjs');
const WorkflowExecution = require('./models/WorkflowExecution.cjs');
const WorkflowExecutionStep = require('./models/WorkflowExecutionStep.cjs');
const ActivityLog = require('./models/ActivityLog.cjs');
const Feedback = require('./models/Feedback.cjs');

/**
 * SQLite to MongoDB Migration Script
 * 
 * This script migrates all data from SQLite to MongoDB.
 * Run with: node src/database/migrate-to-mongo.cjs
 */

async function connectMongoDB() {
  const DATABASE_URL = process.env.DATABASE_URL;
  
  if (!DATABASE_URL) {
    throw new Error('DATABASE_URL environment variable is not set');
  }

  await mongoose.connect(DATABASE_URL);
  console.log('✅ Connected to MongoDB');
}

function connectSQLite() {
  const dbPath = path.join(process.cwd(), 'weave.db');
  const db = new Database(dbPath, { readonly: true });
  console.log('✅ Connected to SQLite');
  return db;
}

async function migrateUsers(db) {
  console.log('\n📦 Migrating users...');
  const users = db.prepare('SELECT * FROM users').all();
  
  if (users.length === 0) {
    console.log('  ⚠️  No users to migrate');
    return new Map();
  }

  const idMap = new Map(); // Map SQLite ID to MongoDB ObjectId
  
  for (const user of users) {
    const newUser = await User.create({
      clerk_user_id: user.clerk_user_id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      createdAt: new Date(user.created_at),
      updatedAt: new Date(user.updated_at)
    });
    
    idMap.set(user.id, newUser._id);
  }
  
  console.log(`  ✅ Migrated ${users.length} users`);
  return idMap;
}

async function migrateConnectedAccounts(db, userIdMap) {
  console.log('\n📦 Migrating connected accounts...');
  const accounts = db.prepare('SELECT * FROM connected_accounts').all();
  
  if (accounts.length === 0) {
    console.log('  ⚠️  No connected accounts to migrate');
    return new Map();
  }

  const idMap = new Map();
  
  for (const account of accounts) {
    const mongoUserId = userIdMap.get(account.user_id);
    if (!mongoUserId) {
      console.log(`  ⚠️  Skipping account ${account.id}: user not found`);
      continue;
    }

    const newAccount = await ConnectedAccount.create({
      user_id: mongoUserId,
      composio_account_id: account.composio_account_id,
      toolkit_slug: account.toolkit_slug,
      toolkit_name: account.toolkit_name,
      auth_config_id: account.auth_config_id,
      status: account.status,
      createdAt: new Date(account.created_at),
      updatedAt: new Date(account.updated_at)
    });
    
    idMap.set(account.id, newAccount._id);
  }
  
  console.log(`  ✅ Migrated ${accounts.length} connected accounts`);
  return idMap;
}

async function migrateAuthConfigs(db) {
  console.log('\n📦 Migrating auth configs...');
  const configs = db.prepare('SELECT * FROM auth_configs').all();
  
  if (configs.length === 0) {
    console.log('  ⚠️  No auth configs to migrate');
    return new Map();
  }

  const idMap = new Map();
  
  for (const config of configs) {
    const newConfig = await AuthConfig.create({
      composio_auth_config_id: config.composio_auth_config_id,
      toolkit_slug: config.toolkit_slug,
      toolkit_name: config.toolkit_name,
      auth_scheme: config.auth_scheme,
      is_composio_managed: Boolean(config.is_composio_managed),
      createdAt: new Date(config.created_at),
      updatedAt: new Date(config.updated_at)
    });
    
    idMap.set(config.id, newConfig._id);
  }
  
  console.log(`  ✅ Migrated ${configs.length} auth configs`);
  return idMap;
}

async function migrateChats(db, userIdMap) {
  console.log('\n📦 Migrating chats...');
  const chats = db.prepare('SELECT * FROM chats').all();
  
  if (chats.length === 0) {
    console.log('  ⚠️  No chats to migrate');
    return new Map();
  }

  const idMap = new Map();
  
  for (const chat of chats) {
    const mongoUserId = userIdMap.get(chat.user_id);
    if (!mongoUserId) {
      console.log(`  ⚠️  Skipping chat ${chat.id}: user not found`);
      continue;
    }

    const newChat = await Chat.create({
      user_id: mongoUserId,
      name: chat.name,
      createdAt: new Date(chat.created_at),
      updatedAt: new Date(chat.updated_at)
    });
    
    idMap.set(chat.id, newChat._id);
  }
  
  console.log(`  ✅ Migrated ${chats.length} chats`);
  return idMap;
}

async function migrateChatMessages(db, chatIdMap) {
  console.log('\n📦 Migrating chat messages...');
  const messages = db.prepare('SELECT * FROM chat_messages').all();
  
  if (messages.length === 0) {
    console.log('  ⚠️  No chat messages to migrate');
    return;
  }

  let migrated = 0;
  for (const message of messages) {
    const mongoChatId = chatIdMap.get(message.chat_id);
    if (!mongoChatId) {
      console.log(`  ⚠️  Skipping message ${message.id}: chat not found`);
      continue;
    }

    await ChatMessage.create({
      chat_id: mongoChatId,
      type: message.type,
      content: message.content,
      status: message.status,
      files: message.files ? JSON.parse(message.files) : null,
      metadata: message.metadata ? JSON.parse(message.metadata) : null,
      created_at: new Date(message.created_at)
    });
    
    migrated++;
  }
  
  console.log(`  ✅ Migrated ${migrated} chat messages`);
}

async function migrateIntegrations(db) {
  console.log('\n📦 Migrating integrations...');
  const integrations = db.prepare('SELECT * FROM integrations').all();
  
  if (integrations.length === 0) {
    console.log('  ⚠️  No integrations to migrate');
    return;
  }

  for (const integration of integrations) {
    await Integration.create({
      integration_id: integration.integration_id,
      slug: integration.slug,
      name: integration.name,
      description: integration.description,
      logo: integration.logo,
      category: integration.category,
      raw_data: integration.raw_data ? JSON.parse(integration.raw_data) : null,
      createdAt: new Date(integration.created_at),
      updatedAt: new Date(integration.updated_at)
    });
  }
  
  console.log(`  ✅ Migrated ${integrations.length} integrations`);
}

async function migrateWorkflows(db, userIdMap) {
  console.log('\n📦 Migrating workflows...');
  const workflows = db.prepare('SELECT * FROM workflows').all();
  
  if (workflows.length === 0) {
    console.log('  ⚠️  No workflows to migrate');
    return;
  }

  let migrated = 0;
  for (const workflow of workflows) {
    const mongoUserId = userIdMap.get(workflow.user_id);
    if (!mongoUserId) {
      console.log(`  ⚠️  Skipping workflow ${workflow.id}: user not found`);
      continue;
    }

    await Workflow.create({
      id: workflow.id,
      user_id: mongoUserId,
      title: workflow.title,
      description: workflow.description,
      workflow_json: JSON.parse(workflow.workflow_json),
      user_inputs: workflow.user_inputs ? JSON.parse(workflow.user_inputs) : {},
      auth_mapping: JSON.parse(workflow.auth_mapping),
      trigger_id: workflow.trigger_id,
      status: workflow.status,
      createdAt: new Date(workflow.created_at),
      updatedAt: new Date(workflow.updated_at)
    });
    
    migrated++;
  }
  
  console.log(`  ✅ Migrated ${migrated} workflows`);
}

async function migrateWorkflowExecutions(db) {
  console.log('\n📦 Migrating workflow executions...');
  const executions = db.prepare('SELECT * FROM workflow_executions').all();
  
  if (executions.length === 0) {
    console.log('  ⚠️  No workflow executions to migrate');
    return new Map();
  }

  const idMap = new Map();
  
  for (const execution of executions) {
    const newExecution = await WorkflowExecution.create({
      workflow_id: execution.workflow_id,
      status: execution.status,
      trigger_data: execution.trigger_data ? JSON.parse(execution.trigger_data) : null,
      error_message: execution.error_message,
      started_at: new Date(execution.started_at),
      completed_at: execution.completed_at ? new Date(execution.completed_at) : null
    });
    
    idMap.set(execution.id, newExecution._id);
  }
  
  console.log(`  ✅ Migrated ${executions.length} workflow executions`);
  return idMap;
}

async function migrateWorkflowExecutionSteps(db, executionIdMap) {
  console.log('\n📦 Migrating workflow execution steps...');
  const steps = db.prepare('SELECT * FROM workflow_execution_steps').all();
  
  if (steps.length === 0) {
    console.log('  ⚠️  No workflow execution steps to migrate');
    return new Map();
  }

  const idMap = new Map();
  let migrated = 0;
  
  for (const step of steps) {
    const mongoExecutionId = executionIdMap.get(step.execution_id);
    if (!mongoExecutionId) {
      console.log(`  ⚠️  Skipping step ${step.id}: execution not found`);
      continue;
    }

    const newStep = await WorkflowExecutionStep.create({
      execution_id: mongoExecutionId,
      step_index: step.step_index,
      step_name: step.step_name,
      app_name: step.app_name,
      action_name: step.action_name,
      status: step.status,
      input_data: step.input_data ? JSON.parse(step.input_data) : null,
      output_data: step.output_data ? JSON.parse(step.output_data) : null,
      error_message: step.error_message,
      started_at: step.started_at ? new Date(step.started_at) : null,
      completed_at: step.completed_at ? new Date(step.completed_at) : null
    });
    
    idMap.set(step.id, newStep._id);
    migrated++;
  }
  
  console.log(`  ✅ Migrated ${migrated} workflow execution steps`);
  return idMap;
}

async function migrateActivityLogs(db, userIdMap, executionIdMap, stepIdMap) {
  console.log('\n📦 Migrating activity logs...');
  const logs = db.prepare('SELECT * FROM activity_logs').all();
  
  if (logs.length === 0) {
    console.log('  ⚠️  No activity logs to migrate');
    return;
  }

  let migrated = 0;
  for (const log of logs) {
    const mongoUserId = userIdMap.get(log.user_id);
    if (!mongoUserId) {
      console.log(`  ⚠️  Skipping log ${log.id}: user not found`);
      continue;
    }

    await ActivityLog.create({
      id: log.id,
      user_id: mongoUserId,
      log_type: log.log_type,
      status: log.status,
      toolkit_slug: log.toolkit_slug,
      action_name: log.action_name,
      display_name: log.display_name,
      duration_ms: log.duration_ms,
      connection_id: log.connection_id,
      session_id: log.session_id,
      input_payload: log.input_payload ? JSON.parse(log.input_payload) : null,
      output_payload: log.output_payload ? JSON.parse(log.output_payload) : null,
      error_message: log.error_message,
      workflow_id: log.workflow_id,
      execution_id: log.execution_id ? executionIdMap.get(log.execution_id) : null,
      step_id: log.step_id ? stepIdMap.get(log.step_id) : null,
      language_sdk: log.language_sdk,
      version: log.version,
      auth_refresh_required: Boolean(log.auth_refresh_required),
      created_at: new Date(log.created_at)
    });
    
    migrated++;
  }
  
  console.log(`  ✅ Migrated ${migrated} activity logs`);
}

async function migrateFeedback(db, userIdMap, chatIdMap) {
  console.log('\n📦 Migrating feedback...');
  const feedbackList = db.prepare('SELECT * FROM feedback').all();
  
  if (feedbackList.length === 0) {
    console.log('  ⚠️  No feedback to migrate');
    return;
  }

  let migrated = 0;
  for (const feedback of feedbackList) {
    const mongoUserId = userIdMap.get(feedback.user_id);
    if (!mongoUserId) {
      console.log(`  ⚠️  Skipping feedback ${feedback.id}: user not found`);
      continue;
    }

    const mongoChatId = feedback.chat_id ? chatIdMap.get(feedback.chat_id) : null;
    
    await Feedback.create({
      chat_id: mongoChatId,
      workflow_id: feedback.workflow_id,
      user_id: mongoUserId,
      score: feedback.score,
      comment: feedback.comment,
      created_at: new Date(feedback.created_at)
    });
    
    migrated++;
  }
  
  console.log(`  ✅ Migrated ${migrated} feedback entries`);
}

async function runMigration() {
  try {
    console.log('🚀 Starting SQLite to MongoDB migration...\n');
    
    // Connect to both databases
    await connectMongoDB();
    const sqliteDb = connectSQLite();
    
    // Clear MongoDB collections (optional - remove if you want to keep existing data)
    console.log('\n🧹 Clearing MongoDB collections...');
    await User.deleteMany({});
    await ConnectedAccount.deleteMany({});
    await AuthConfig.deleteMany({});
    await Chat.deleteMany({});
    await ChatMessage.deleteMany({});
    await Integration.deleteMany({});
    await Workflow.deleteMany({});
    await WorkflowExecution.deleteMany({});
    await WorkflowExecutionStep.deleteMany({});
    await ActivityLog.deleteMany({});
    await Feedback.deleteMany({});
    console.log('  ✅ Collections cleared');
    
    // Migrate data (order matters due to foreign keys)
    const userIdMap = await migrateUsers(sqliteDb);
    const connectedAccountIdMap = await migrateConnectedAccounts(sqliteDb, userIdMap);
    const authConfigIdMap = await migrateAuthConfigs(sqliteDb);
    const chatIdMap = await migrateChats(sqliteDb, userIdMap);
    await migrateChatMessages(sqliteDb, chatIdMap);
    await migrateIntegrations(sqliteDb);
    await migrateWorkflows(sqliteDb, userIdMap);
    const executionIdMap = await migrateWorkflowExecutions(sqliteDb);
    const stepIdMap = await migrateWorkflowExecutionSteps(sqliteDb, executionIdMap);
    await migrateActivityLogs(sqliteDb, userIdMap, executionIdMap, stepIdMap);
    await migrateFeedback(sqliteDb, userIdMap, chatIdMap);
    
    // Verification
    console.log('\n📊 Migration Summary:');
    console.log(`  Users: ${await User.countDocuments()}`);
    console.log(`  Connected Accounts: ${await ConnectedAccount.countDocuments()}`);
    console.log(`  Auth Configs: ${await AuthConfig.countDocuments()}`);
    console.log(`  Chats: ${await Chat.countDocuments()}`);
    console.log(`  Chat Messages: ${await ChatMessage.countDocuments()}`);
    console.log(`  Integrations: ${await Integration.countDocuments()}`);
    console.log(`  Workflows: ${await Workflow.countDocuments()}`);
    console.log(`  Workflow Executions: ${await WorkflowExecution.countDocuments()}`);
    console.log(`  Workflow Execution Steps: ${await WorkflowExecutionStep.countDocuments()}`);
    console.log(`  Activity Logs: ${await ActivityLog.countDocuments()}`);
    console.log(`  Feedback: ${await Feedback.countDocuments()}`);
    
    console.log('\n✅ Migration completed successfully!');
    
    // Close connections
    sqliteDb.close();
    await mongoose.connection.close();
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run migration
runMigration();

