const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  log_type: {
    type: String,
    required: true,
    enum: ['workflow_execution', 'tool_execution', 'trigger_event', 'auth_event', 'system_event'],
    index: true
  },
  status: {
    type: String,
    required: true,
    enum: ['success', 'failed', 'running', 'cancelled'],
    index: true
  },
  toolkit_slug: {
    type: String,
    default: null,
    index: true
  },
  action_name: {
    type: String,
    default: null
  },
  display_name: {
    type: String,
    default: null
  },
  duration_ms: {
    type: Number,
    default: null
  },
  connection_id: {
    type: String,
    default: null
  },
  session_id: {
    type: String,
    default: null
  },
  input_payload: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  output_payload: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  error_message: {
    type: String,
    default: null
  },
  workflow_id: {
    type: String,
    default: null,
    index: true
  },
  execution_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WorkflowExecution',
    default: null
  },
  step_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WorkflowExecutionStep',
    default: null
  },
  language_sdk: {
    type: String,
    default: 'COMPOSIO-V3-NODE-SDK'
  },
  version: {
    type: String,
    default: null
  },
  auth_refresh_required: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: false },
  collection: 'activity_logs'
});

// Additional indexes
activityLogSchema.index({ created_at: 1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);

