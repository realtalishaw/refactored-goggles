const mongoose = require('mongoose');

const integrationSchema = new mongoose.Schema({
  integration_id: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  slug: {
    type: String,
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    index: true
  },
  description: {
    type: String,
    default: null
  },
  logo: {
    type: String,
    default: null
  },
  category: {
    type: String,
    default: null,
    index: true
  },
  raw_data: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  }
}, {
  timestamps: true,
  collection: 'integrations'
});

module.exports = mongoose.model('Integration', integrationSchema);

