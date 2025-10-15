const { createClient } = require('@supabase/supabase-js');

// Supabase connection
let supabaseClient = null;

const getSupabaseClient = () => {
  if (supabaseClient) {
    return supabaseClient;
  }

  const supabaseUrl = process.env.SUPABASE_PROJECT_URL;
  const supabaseKey = process.env.SUPABASE_API_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('SUPABASE_PROJECT_URL and SUPABASE_API_KEY environment variables must be set');
  }

  supabaseClient = createClient(supabaseUrl, supabaseKey);
  console.log('✅ Supabase client initialized successfully');
  
  return supabaseClient;
};

// Helper function to convert MongoDB ObjectId-like strings to UUIDs for queries
// This is just for compatibility - in a real migration you'd update all references
const convertIdFormat = (id) => {
  // If it's already a UUID, return it
  if (id && id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) {
    return id;
  }
  // Otherwise, we'll need to handle this differently in each service
  return id;
};

module.exports = {
  getSupabaseClient,
  convertIdFormat
};

