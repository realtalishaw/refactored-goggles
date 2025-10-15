const mongoose = require('mongoose');

const authConfigSchema = new mongoose.Schema({
  composio_auth_config_id: {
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
  auth_scheme: {
    type: String,
    required: true
  },
  is_composio_managed: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  collection: 'auth_configs'
});

module.exports = mongoose.model('AuthConfig', authConfigSchema);

