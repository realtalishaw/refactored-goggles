const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  clerk_user_id: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  email: {
    type: String,
    default: null
  },
  first_name: {
    type: String,
    default: null
  },
  last_name: {
    type: String,
    default: null
  }
}, {
  timestamps: true,
  collection: 'users'
});

module.exports = mongoose.model('User', userSchema);

