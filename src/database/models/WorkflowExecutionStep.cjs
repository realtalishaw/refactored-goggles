const mongoose = require('mongoose');

const workflowExecutionStepSchema = new mongoose.Schema({
  execution_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WorkflowExecution',
    required: true,
    index: true
  },
  step_index: {
    type: Number,
    required: true,
    index: true
  },
  step_name: {
    type: String,
    required: true
  },
  app_name: {
    type: String,
    required: true
  },
  action_name: {
    type: String,
    required: true
  },
  status: {
    type: String,
    default: 'pending',
    enum: ['pending', 'running', 'completed', 'failed', 'skipped'],
    index: true
  },
  input_data: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  output_data: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  error_message: {
    type: String,
    default: null
  },
  started_at: {
    type: Date,
    default: null
  },
  completed_at: {
    type: Date,
    default: null
  }
}, {
  timestamps: false,
  collection: 'workflow_execution_steps'
});

module.exports = mongoose.model('WorkflowExecutionStep', workflowExecutionStepSchema);

