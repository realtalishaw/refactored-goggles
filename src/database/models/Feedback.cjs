const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
  chat_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Chat',
    default: null,
    index: true
  },
  workflow_id: {
    type: String,
    default: null,
    index: true
  },
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  score: {
    type: Number,
    required: true,
    enum: [0, 1],
    index: true
  },
  comment: {
    type: String,
    default: null
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: false },
  collection: 'feedback'
});

// Validation: Either chat_id or workflow_id must be set, but not both
feedbackSchema.pre('save', function(next) {
  if ((this.chat_id && this.workflow_id) || (!this.chat_id && !this.workflow_id)) {
    next(new Error('Either chat_id or workflow_id must be set, but not both'));
  } else {
    next();
  }
});

// Additional indexes
feedbackSchema.index({ created_at: 1 });

module.exports = mongoose.model('Feedback', feedbackSchema);

