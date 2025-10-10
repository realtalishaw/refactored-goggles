-- Users table to store Clerk user information
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    clerk_user_id TEXT UNIQUE NOT NULL,
    email TEXT,
    first_name TEXT,
    last_name TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create index on clerk_user_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_clerk_user_id ON users(clerk_user_id);

-- Create trigger to update updated_at timestamp
CREATE TRIGGER IF NOT EXISTS update_users_timestamp 
    AFTER UPDATE ON users
    BEGIN
        UPDATE users SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

-- Connected accounts table to store Composio connected accounts
CREATE TABLE IF NOT EXISTS connected_accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    composio_account_id TEXT UNIQUE NOT NULL,
    toolkit_slug TEXT NOT NULL,
    toolkit_name TEXT NOT NULL,
    auth_config_id TEXT NOT NULL,
    status TEXT DEFAULT 'active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_connected_accounts_user_id ON connected_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_connected_accounts_toolkit_slug ON connected_accounts(toolkit_slug);
CREATE INDEX IF NOT EXISTS idx_connected_accounts_composio_account_id ON connected_accounts(composio_account_id);

-- Create trigger to update connected_accounts updated_at timestamp
CREATE TRIGGER IF NOT EXISTS update_connected_accounts_timestamp 
    AFTER UPDATE ON connected_accounts
    BEGIN
        UPDATE connected_accounts SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

-- Auth configs table to store Composio auth configurations
CREATE TABLE IF NOT EXISTS auth_configs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    composio_auth_config_id TEXT UNIQUE NOT NULL,
    toolkit_slug TEXT NOT NULL,
    toolkit_name TEXT NOT NULL,
    auth_scheme TEXT NOT NULL,
    is_composio_managed BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for auth_configs
CREATE INDEX IF NOT EXISTS idx_auth_configs_toolkit_slug ON auth_configs(toolkit_slug);
CREATE INDEX IF NOT EXISTS idx_auth_configs_composio_id ON auth_configs(composio_auth_config_id);

-- Create trigger to update auth_configs updated_at timestamp
CREATE TRIGGER IF NOT EXISTS update_auth_configs_timestamp 
    AFTER UPDATE ON auth_configs
    BEGIN
        UPDATE auth_configs SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

-- Chats table to store chat conversations
CREATE TABLE IF NOT EXISTS chats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- Create indexes for chats
CREATE INDEX IF NOT EXISTS idx_chats_user_id ON chats(user_id);
CREATE INDEX IF NOT EXISTS idx_chats_created_at ON chats(created_at);

-- Create trigger to update chats updated_at timestamp
CREATE TRIGGER IF NOT EXISTS update_chats_timestamp 
    AFTER UPDATE ON chats
    BEGIN
        UPDATE chats SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

-- Chat messages table to store individual messages
CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chat_id INTEGER NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('user', 'agent')),
    content TEXT NOT NULL,
    status TEXT DEFAULT 'complete' CHECK (status IN ('pending', 'running', 'complete', 'error')),
    files TEXT, -- JSON string for file attachments
    metadata TEXT, -- JSON string for additional message metadata
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (chat_id) REFERENCES chats (id) ON DELETE CASCADE
);

-- Create indexes for chat_messages
CREATE INDEX IF NOT EXISTS idx_chat_messages_chat_id ON chat_messages(chat_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_chat_messages_type ON chat_messages(type);

-- Integrations table to cache available integrations from Weave API
CREATE TABLE IF NOT EXISTS integrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    integration_id TEXT UNIQUE NOT NULL,
    slug TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    logo TEXT,
    category TEXT,
    raw_data TEXT, -- JSON string for full integration data
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for integrations
CREATE INDEX IF NOT EXISTS idx_integrations_integration_id ON integrations(integration_id);
CREATE INDEX IF NOT EXISTS idx_integrations_slug ON integrations(slug);
CREATE INDEX IF NOT EXISTS idx_integrations_category ON integrations(category);
CREATE INDEX IF NOT EXISTS idx_integrations_name ON integrations(name);

-- Create trigger to update integrations updated_at timestamp
CREATE TRIGGER IF NOT EXISTS update_integrations_timestamp 
    AFTER UPDATE ON integrations
    BEGIN
        UPDATE integrations SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

-- Workflows table to store created workflows
CREATE TABLE IF NOT EXISTS workflows (
    id TEXT PRIMARY KEY, -- UUID from suggestion_id
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    workflow_json TEXT NOT NULL, -- Full workflow JSON from Weave API
    user_inputs TEXT, -- JSON object with user-provided values for {{inputs.x}} placeholders
    auth_mapping TEXT NOT NULL, -- JSON mapping of toolkit_slug to composio_account_id
    trigger_id TEXT, -- Composio trigger ID for this workflow
    status TEXT DEFAULT 'testing' CHECK (status IN ('active', 'paused', 'testing', 'error')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- Create indexes for workflows
CREATE INDEX IF NOT EXISTS idx_workflows_user_id ON workflows(user_id);
CREATE INDEX IF NOT EXISTS idx_workflows_status ON workflows(status);

-- Create trigger to update workflows updated_at timestamp
CREATE TRIGGER IF NOT EXISTS update_workflows_timestamp 
    AFTER UPDATE ON workflows
    BEGIN
        UPDATE workflows SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

-- Workflow executions table to track execution runs
CREATE TABLE IF NOT EXISTS workflow_executions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workflow_id TEXT NOT NULL, -- UUID reference to workflows.id
    status TEXT DEFAULT 'running' CHECK (status IN ('running', 'completed', 'failed', 'cancelled')),
    trigger_data TEXT, -- JSON data from trigger event
    error_message TEXT,
    started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    FOREIGN KEY (workflow_id) REFERENCES workflows (id) ON DELETE CASCADE
);

-- Create indexes for workflow_executions
CREATE INDEX IF NOT EXISTS idx_workflow_executions_workflow_id ON workflow_executions(workflow_id);
CREATE INDEX IF NOT EXISTS idx_workflow_executions_status ON workflow_executions(status);
CREATE INDEX IF NOT EXISTS idx_workflow_executions_started_at ON workflow_executions(started_at);

-- Workflow execution steps table to track individual step results
CREATE TABLE IF NOT EXISTS workflow_execution_steps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    execution_id INTEGER NOT NULL,
    step_index INTEGER NOT NULL,
    step_name TEXT NOT NULL,
    app_name TEXT NOT NULL,
    action_name TEXT NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed', 'skipped')),
    input_data TEXT, -- JSON input parameters
    output_data TEXT, -- JSON output result
    error_message TEXT,
    started_at DATETIME,
    completed_at DATETIME,
    FOREIGN KEY (execution_id) REFERENCES workflow_executions (id) ON DELETE CASCADE
);

-- Create indexes for workflow_execution_steps
CREATE INDEX IF NOT EXISTS idx_workflow_execution_steps_execution_id ON workflow_execution_steps(execution_id);
CREATE INDEX IF NOT EXISTS idx_workflow_execution_steps_status ON workflow_execution_steps(status);

-- Activity logs table for comprehensive logging
CREATE TABLE IF NOT EXISTS activity_logs (
    id TEXT PRIMARY KEY, -- UUID for log entry
    user_id INTEGER NOT NULL,
    log_type TEXT NOT NULL CHECK (log_type IN ('workflow_execution', 'tool_execution', 'trigger_event', 'auth_event', 'system_event')),
    status TEXT NOT NULL CHECK (status IN ('success', 'failed', 'running', 'cancelled')),
    
    -- Tool/action information
    toolkit_slug TEXT, -- e.g., 'googlecalendar', 'gmail'
    action_name TEXT, -- e.g., 'GOOGLECALENDAR_CREATE_EVENT'
    display_name TEXT, -- e.g., 'Create Calendar Event'
    
    -- Execution details
    duration_ms INTEGER, -- Execution time in milliseconds
    connection_id TEXT, -- Composio connection ID
    session_id TEXT, -- User session identifier
    
    -- Data payloads
    input_payload TEXT, -- JSON input data
    output_payload TEXT, -- JSON output data
    error_message TEXT, -- Error details if failed
    
    -- Context
    workflow_id TEXT, -- Associated workflow UUID
    execution_id INTEGER, -- Associated execution ID
    step_id INTEGER, -- Associated step ID
    
    -- Metadata
    language_sdk TEXT DEFAULT 'COMPOSIO-V3-NODE-SDK', -- SDK used
    version TEXT, -- Tool version
    auth_refresh_required BOOLEAN DEFAULT FALSE,
    
    -- Timestamps
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    FOREIGN KEY (workflow_id) REFERENCES workflows (id) ON DELETE SET NULL,
    FOREIGN KEY (execution_id) REFERENCES workflow_executions (id) ON DELETE SET NULL,
    FOREIGN KEY (step_id) REFERENCES workflow_execution_steps (id) ON DELETE SET NULL
);

-- Create indexes for activity_logs
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_log_type ON activity_logs(log_type);
CREATE INDEX IF NOT EXISTS idx_activity_logs_status ON activity_logs(status);
CREATE INDEX IF NOT EXISTS idx_activity_logs_toolkit_slug ON activity_logs(toolkit_slug);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_activity_logs_workflow_id ON activity_logs(workflow_id);
CREATE INDEX IF NOT EXISTS idx_workflow_execution_steps_step_index ON workflow_execution_steps(step_index);

-- Feedback table to store user feedback on threads and workflows
CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chat_id INTEGER, -- Optional: for chat feedback
    workflow_id TEXT, -- Optional: for workflow feedback (UUID)
    user_id INTEGER NOT NULL,
    score INTEGER NOT NULL CHECK (score IN (0, 1)), -- 0 for thumbs down, 1 for thumbs up
    comment TEXT, -- Optional additional feedback text
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (chat_id) REFERENCES chats (id) ON DELETE CASCADE,
    FOREIGN KEY (workflow_id) REFERENCES workflows (id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CHECK ((chat_id IS NOT NULL AND workflow_id IS NULL) OR (chat_id IS NULL AND workflow_id IS NOT NULL))
);

-- Create indexes for feedback
CREATE INDEX IF NOT EXISTS idx_feedback_chat_id ON feedback(chat_id);
CREATE INDEX IF NOT EXISTS idx_feedback_workflow_id ON feedback(workflow_id);
CREATE INDEX IF NOT EXISTS idx_feedback_user_id ON feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_score ON feedback(score);
CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON feedback(created_at);
