const { getSupabaseClient } = require('./supabase.cjs');

// Supabase connection
let isConnected = false;

const connectDB = async () => {
  if (isConnected) {
    console.log('Supabase client already initialized');
    return;
  }

  try {
    // Initialize Supabase client
    getSupabaseClient();
    
    isConnected = true;
    console.log('✅ Supabase client initialized successfully');
    
  } catch (error) {
    console.error('❌ Supabase initialization failed:', error);
    throw error;
  }
};

// Export connection function
module.exports = {
  connectDB,
  getSupabaseClient
};
