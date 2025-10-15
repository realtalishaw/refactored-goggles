const { getSupabaseClient } = require('./supabase.cjs');

// Create a new user
const createUser = async (userData) => {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('users')
    .insert({
      clerk_user_id: userData.clerk_user_id,
      email: userData.email || null,
      first_name: userData.first_name || null,
      last_name: userData.last_name || null
    })
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to create user: ${error.message}`);
  }
  
  return data;
};

// Get user by ID
const getUserById = async (id) => {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', id)
    .single();
  
  if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
    throw new Error(`Failed to get user: ${error.message}`);
  }
  
  return data;
};

// Get user by Clerk user ID
const getUserByClerkId = async (clerk_user_id) => {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('clerk_user_id', clerk_user_id)
    .single();
  
  if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
    throw new Error(`Failed to get user by Clerk ID: ${error.message}`);
  }
  
  return data;
};

// Update user
const updateUser = async (id, userData) => {
  const updateFields = {};
  
  if (userData.email !== undefined) {
    updateFields.email = userData.email;
  }
  if (userData.first_name !== undefined) {
    updateFields.first_name = userData.first_name;
  }
  if (userData.last_name !== undefined) {
    updateFields.last_name = userData.last_name;
  }
  
  if (Object.keys(updateFields).length === 0) {
    return getUserById(id);
  }
  
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('users')
    .update(updateFields)
    .eq('id', id)
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to update user: ${error.message}`);
  }
  
  return data;
};

// Delete user
const deleteUser = async (id) => {
  const supabase = getSupabaseClient();
  
  const { error } = await supabase
    .from('users')
    .delete()
    .eq('id', id);
  
  if (error) {
    throw new Error(`Failed to delete user: ${error.message}`);
  }
  
  return true;
};

// Get all users (for admin purposes)
const getAllUsers = async () => {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) {
    throw new Error(`Failed to get all users: ${error.message}`);
  }
  
  return data || [];
};

// Check if user exists by Clerk user ID
const userExists = async (clerk_user_id) => {
  const supabase = getSupabaseClient();
  
  const { count, error } = await supabase
    .from('users')
    .select('id', { count: 'exact', head: true })
    .eq('clerk_user_id', clerk_user_id);
  
  if (error) {
    throw new Error(`Failed to check if user exists: ${error.message}`);
  }
  
  return count > 0;
};

module.exports = {
  createUser,
  getUserById,
  getUserByClerkId,
  updateUser,
  deleteUser,
  getAllUsers,
  userExists
};
