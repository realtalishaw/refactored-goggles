const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true
  }
}, {
  timestamps: true,
  collection: 'chats'
});

// Additional indexes
chatSchema.index({ createdAt: 1 });

module.exports = mongoose.model('Chat', chatSchema);

