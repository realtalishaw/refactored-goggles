const mongoose = require('mongoose');

const connectedAccountSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  composio_account_id: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  toolkit_slug: {
    type: String,
    required: true,
    index: true
  },
  toolkit_name: {
    type: String,
    required: true
  },
  auth_config_id: {
    type: String,
    required: true
  },
  status: {
    type: String,
    default: 'active'
  }
}, {
  timestamps: true,
  collection: 'connected_accounts'
});

module.exports = mongoose.model('ConnectedAccount', connectedAccountSchema);

