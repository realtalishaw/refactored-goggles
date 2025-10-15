const { getSupabaseClient } = require('./supabase.cjs');

const createConnectedAccount = async (data) => {
  const supabase = getSupabaseClient();
  
  const { data: account, error } = await supabase
    .from('connected_accounts')
    .insert({
      user_id: data.user_id,
      composio_account_id: data.composio_account_id,
      toolkit_slug: data.toolkit_slug,
      toolkit_name: data.toolkit_name,
      auth_config_id: data.auth_config_id,
      status: data.status || 'active'
    })
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to create connected account: ${error.message}`);
  }
  
  return account;
};

const getConnectedAccountById = async (id) => {
  const supabase = getSupabaseClient();
  
  const { data: account, error } = await supabase
    .from('connected_accounts')
    .select('*')
    .eq('id', id)
    .single();
  
  if (error) {
    throw new Error('Connected account not found');
  }
  
  return account;
};

const getConnectedAccountsByUserId = async (userId) => {
  const supabase = getSupabaseClient();
  
  const { data: accounts, error } = await supabase
    .from('connected_accounts')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  
  if (error) {
    throw new Error(`Failed to get connected accounts: ${error.message}`);
  }
  
  return accounts || [];
};

const getConnectedAccountByComposioId = async (composioAccountId) => {
  const supabase = getSupabaseClient();
  
  const { data: account, error } = await supabase
    .from('connected_accounts')
    .select('*')
    .eq('composio_account_id', composioAccountId)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    throw new Error(`Failed to get connected account: ${error.message}`);
  }
  
  return account;
};

const getConnectedAccountByUserAndToolkit = async (userId, toolkitSlug) => {
  const supabase = getSupabaseClient();
  
  const { data: account, error } = await supabase
    .from('connected_accounts')
    .select('*')
    .eq('user_id', userId)
    .eq('toolkit_slug', toolkitSlug)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    throw new Error(`Failed to get connected account: ${error.message}`);
  }
  
  return account;
};

const updateConnectedAccountStatus = async (id, status) => {
  const supabase = getSupabaseClient();
  
  const { data: account, error } = await supabase
    .from('connected_accounts')
    .update({ status })
    .eq('id', id)
    .select()
    .single();
  
  if (error) {
    throw new Error('Connected account not found');
  }
  
  return account;
};

const deleteConnectedAccount = async (id) => {
  const supabase = getSupabaseClient();
  
  const { error } = await supabase
    .from('connected_accounts')
    .delete()
    .eq('id', id);
  
  if (error) {
    throw new Error(`Failed to delete connected account: ${error.message}`);
  }
  
  return true;
};

const deleteConnectedAccountByComposioId = async (composioAccountId) => {
  const supabase = getSupabaseClient();
  
  const { error } = await supabase
    .from('connected_accounts')
    .delete()
    .eq('composio_account_id', composioAccountId);
  
  if (error) {
    throw new Error(`Failed to delete connected account: ${error.message}`);
  }
  
  return true;
};

module.exports = {
  createConnectedAccount,
  getConnectedAccountById,
  getConnectedAccountsByUserId,
  getConnectedAccountByComposioId,
  getConnectedAccountByUserAndToolkit,
  updateConnectedAccountStatus,
  deleteConnectedAccount,
  deleteConnectedAccountByComposioId
};
