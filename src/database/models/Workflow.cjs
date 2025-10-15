const mongoose = require('mongoose');

const workflowSchema = new mongoose.Schema({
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
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    default: null
  },
  workflow_json: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  user_inputs: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  auth_mapping: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  trigger_id: {
    type: String,
    default: null
  },
  status: {
    type: String,
    default: 'testing',
    enum: ['active', 'paused', 'testing', 'error'],
    index: true
  }
}, {
  timestamps: true,
  collection: 'workflows'
});

module.exports = mongoose.model('Workflow', workflowSchema);

