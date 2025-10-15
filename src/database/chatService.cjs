const { getSupabaseClient } = require('./supabase.cjs');

// Create a new chat
const createChat = async (userId, name) => {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('chats')
    .insert({
      user_id: userId,
      name
    })
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to create chat: ${error.message}`);
  }
  
  return data;
};

// Get chat by ID
const getChatById = async (id) => {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('chats')
    .select('*')
    .eq('id', id)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    throw new Error(`Failed to get chat: ${error.message}`);
  }
  
  return data;
};

// Get all chats for a user, ordered by most recent
const getChatsByUserId = async (userId) => {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('chats')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });
  
  if (error) {
    throw new Error(`Failed to get chats: ${error.message}`);
  }
  
  return data || [];
};

// Update chat name
const updateChatName = async (id, name) => {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('chats')
    .update({ name })
    .eq('id', id)
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to update chat name: ${error.message}`);
  }
  
  return data;
};

// Delete a chat
const deleteChat = async (id) => {
  const supabase = getSupabaseClient();
  
  // Delete the chat (messages will be deleted automatically due to CASCADE)
  const { error } = await supabase
    .from('chats')
    .delete()
    .eq('id', id);
  
  if (error) {
    throw new Error(`Failed to delete chat: ${error.message}`);
  }
  
  return true;
};

// Create a new chat message
const createChatMessage = async (chatId, type, content, status = 'complete', files = null, metadata = null) => {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('chat_messages')
    .insert({
      chat_id: chatId,
      type,
      content,
      status,
      files,
      metadata
    })
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to create chat message: ${error.message}`);
  }
  
  // Update chat's updated_at timestamp
  await supabase
    .from('chats')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', chatId);
  
  return data;
};

// Get chat message by ID
const getChatMessageById = async (id) => {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('id', id)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    throw new Error(`Failed to get chat message: ${error.message}`);
  }
  
  return data;
};

// Get all messages for a chat, ordered by creation time
const getChatMessagesByChatId = async (chatId) => {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('chat_id', chatId)
    .order('created_at', { ascending: true });
  
  if (error) {
    throw new Error(`Failed to get chat messages: ${error.message}`);
  }
  
  // Merge metadata fields into the message object
  return (data || []).map(message => {
    if (message.metadata && typeof message.metadata === 'object') {
      Object.assign(message, message.metadata);
    }
    return message;
  });
};

// Update message status
const updateMessageStatus = async (id, status) => {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('chat_messages')
    .update({ status })
    .eq('id', id)
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to update message status: ${error.message}`);
  }
  
  return data;
};

// Update message content (for streaming)
const updateMessageContent = async (id, content) => {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('chat_messages')
    .update({ content })
    .eq('id', id)
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to update message content: ${error.message}`);
  }
  
  return data;
};

// Get recent chats with message count
const getRecentChatsWithMessageCount = async (userId, limit = 10) => {
  const supabase = getSupabaseClient();
  
  // Get chats with message count
  const { data, error } = await supabase
    .from('chats')
    .select(`
      *,
      messages:chat_messages(count)
    `)
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(limit);
  
  if (error) {
    throw new Error(`Failed to get recent chats: ${error.message}`);
  }
  
  // Transform the data to match the expected format
  return (data || []).map(chat => ({
    ...chat,
    message_count: chat.messages?.[0]?.count || 0
  }));
};

module.exports = {
  createChat,
  getChatById,
  getChatsByUserId,
  updateChatName,
  deleteChat,
  createChatMessage,
  getChatMessageById,
  getChatMessagesByChatId,
  updateMessageStatus,
  updateMessageContent,
  getRecentChatsWithMessageCount
};
