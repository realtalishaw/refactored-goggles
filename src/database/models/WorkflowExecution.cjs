const mongoose = require('mongoose');

const workflowExecutionSchema = new mongoose.Schema({
  workflow_id: {
    type: String,
    required: true,
    index: true
  },
  status: {
    type: String,
    default: 'running',
    enum: ['running', 'completed', 'failed', 'cancelled'],
    index: true
  },
  trigger_data: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  error_message: {
    type: String,
    default: null
  },
  started_at: {
    type: Date,
    default: Date.now,
    index: true
  },
  completed_at: {
    type: Date,
    default: null
  }
}, {
  timestamps: false,
  collection: 'workflow_executions'
});

module.exports = mongoose.model('WorkflowExecution', workflowExecutionSchema);

