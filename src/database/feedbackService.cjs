const { getSupabaseClient } = require('./supabase.cjs');

/**
 * Creates a new feedback entry
 */
async function createFeedback(chatId, workflowId, userId, score, comment = null) {
  const supabase = getSupabaseClient();
  
  const { data: feedback, error } = await supabase
    .from('feedback')
    .insert({
      chat_id: chatId,
      workflow_id: workflowId,
      user_id: userId,
      score,
      comment
    })
    .select()
    .single();
  
  if (error) {
    throw new Error(`Failed to create feedback: ${error.message}`);
  }
  
  return feedback;
}

/**
 * Gets feedback for a specific chat
 */
async function getFeedbackByChatId(chatId) {
  const supabase = getSupabaseClient();
  
  const { data: feedbackList, error } = await supabase
    .from('feedback')
    .select(`
      *,
      user:users(email, first_name, last_name)
    `)
    .eq('chat_id', chatId)
    .order('created_at', { ascending: false });
  
  if (error) {
    throw new Error(`Failed to get feedback: ${error.message}`);
  }
  
  // Flatten user data to match expected format
  return (feedbackList || []).map(f => ({
    ...f,
    email: f.user?.email,
    first_name: f.user?.first_name,
    last_name: f.user?.last_name,
    user_id: f.user_id // Keep the original user_id as UUID
  }));
}

/**
 * Gets all feedback
 */
async function getAllFeedback() {
  const supabase = getSupabaseClient();
  
  const { data: feedbackList, error } = await supabase
    .from('feedback')
    .select(`
      *,
      user:users(email, first_name, last_name),
      chat:chats(name)
    `)
    .order('created_at', { ascending: false });
  
  if (error) {
    throw new Error(`Failed to get all feedback: ${error.message}`);
  }
  
  // Flatten user and chat data
  return (feedbackList || []).map(f => ({
    ...f,
    email: f.user?.email,
    first_name: f.user?.first_name,
    last_name: f.user?.last_name,
    chat_name: f.chat?.name,
    workflow_title: null, // Would need separate query for workflows
    user_id: f.user_id // Keep the original user_id as UUID
  }));
}

/**
 * Gets feedback statistics (count, average satisfaction)
 */
async function getFeedbackStats() {
  const supabase = getSupabaseClient();
  
  const { data: feedbackList, error } = await supabase
    .from('feedback')
    .select('score');
  
  if (error) {
    throw new Error(`Failed to get feedback stats: ${error.message}`);
  }
  
  if (!feedbackList || feedbackList.length === 0) {
    return {
      total_feedback: 0,
      total_positive: 0,
      satisfaction_percentage: 0
    };
  }
  
  const totalFeedback = feedbackList.length;
  const totalPositive = feedbackList.filter(f => f.score === 1).length;
  const avgScore = feedbackList.reduce((sum, f) => sum + f.score, 0) / totalFeedback;
  
  return {
    total_feedback: totalFeedback,
    total_positive: totalPositive,
    satisfaction_percentage: Math.round(avgScore * 100 * 100) / 100
  };
}

/**
 * Deletes feedback by ID
 */
async function deleteFeedback(feedbackId) {
  const supabase = getSupabaseClient();
  
  const { error } = await supabase
    .from('feedback')
    .delete()
    .eq('id', feedbackId);
  
  if (error) {
    throw new Error(`Failed to delete feedback: ${error.message}`);
  }
  
  return { deleted: true };
}

module.exports = {
  createFeedback,
  getFeedbackByChatId,
  getAllFeedback,
  getFeedbackStats,
  deleteFeedback
};
