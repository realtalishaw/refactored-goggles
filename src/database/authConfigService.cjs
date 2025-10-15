const { getSupabaseClient } = require('./supabase.cjs');

const createAuthConfig = async (data) => {
  const supabase = getSupabaseClient();
  
  const { data: config, error } = await supabase
    .from('auth_configs')
    .insert({
      composio_auth_config_id: data.composio_auth_config_id,
      toolkit_slug: data.toolkit_slug,
      toolkit_name: data.toolkit_name,
      auth_scheme: data.auth_scheme,
      is_composio_managed: data.is_composio_managed !== undefined ? data.is_composio_managed : true
    })
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to create auth config: ${error.message}`);
  }
  
  return config;
};

const getAuthConfigById = async (id) => {
  const supabase = getSupabaseClient();
  
  const { data: config, error } = await supabase
    .from('auth_configs')
    .select('*')
    .eq('id', id)
    .single();
  
  if (error) {
    throw new Error('Auth config not found');
  }
  
  return config;
};

const getAuthConfigByComposioId = async (composioAuthConfigId) => {
  const supabase = getSupabaseClient();
  
  const { data: config, error } = await supabase
    .from('auth_configs')
    .select('*')
    .eq('composio_auth_config_id', composioAuthConfigId)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    throw new Error(`Failed to get auth config: ${error.message}`);
  }
  
  return config;
};

const getAuthConfigByToolkitSlug = async (toolkitSlug) => {
  const supabase = getSupabaseClient();
  
  const { data: config, error } = await supabase
    .from('auth_configs')
    .select('*')
    .eq('toolkit_slug', toolkitSlug)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    throw new Error(`Failed to get auth config: ${error.message}`);
  }
  
  return config;
};

const getAllAuthConfigs = async () => {
  const supabase = getSupabaseClient();
  
  const { data: configs, error } = await supabase
    .from('auth_configs')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) {
    throw new Error(`Failed to get all auth configs: ${error.message}`);
  }
  
  return configs || [];
};

const updateAuthConfig = async (id, data) => {
  const updateFields = {};
  
  if (data.toolkit_name !== undefined) {
    updateFields.toolkit_name = data.toolkit_name;
  }
  
  if (data.auth_scheme !== undefined) {
    updateFields.auth_scheme = data.auth_scheme;
  }
  
  if (data.is_composio_managed !== undefined) {
    updateFields.is_composio_managed = data.is_composio_managed;
  }
  
  if (Object.keys(updateFields).length === 0) {
    return getAuthConfigById(id);
  }
  
  const supabase = getSupabaseClient();
  
  const { data: config, error } = await supabase
    .from('auth_configs')
    .update(updateFields)
    .eq('id', id)
    .select()
    .single();
  
  if (error) {
    throw new Error('Auth config not found');
  }
  
  return config;
};

const deleteAuthConfig = async (id) => {
  const supabase = getSupabaseClient();
  
  const { error } = await supabase
    .from('auth_configs')
    .delete()
    .eq('id', id);
  
  if (error) {
    throw new Error(`Failed to delete auth config: ${error.message}`);
  }
  
  return true;
};

module.exports = {
  createAuthConfig,
  getAuthConfigById,
  getAuthConfigByComposioId,
  getAuthConfigByToolkitSlug,
  getAllAuthConfigs,
  updateAuthConfig,
  deleteAuthConfig
};
