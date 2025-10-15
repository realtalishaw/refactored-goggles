const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema({
  chat_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Chat',
    required: true,
    index: true
  },
  type: {
    type: String,
    required: true,
    enum: ['user', 'agent'],
    index: true
  },
  content: {
    type: String,
    required: true
  },
  status: {
    type: String,
    default: 'complete',
    enum: ['pending', 'running', 'complete', 'error']
  },
  files: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: false },
  collection: 'chat_messages'
});

// Additional indexes
chatMessageSchema.index({ created_at: 1 });

module.exports = mongoose.model('ChatMessage', chatMessageSchema);

