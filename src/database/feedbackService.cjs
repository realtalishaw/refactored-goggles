const db = require('./db.cjs');

/**
 * Creates a new feedback entry
 */
async function createFeedback(chatId, workflowId, userId, score, comment = null) {
  const sql = `
    INSERT INTO feedback (chat_id, workflow_id, user_id, score, comment)
    VALUES (?, ?, ?, ?, ?)
  `;
  
  const stmt = db.prepare(sql);
  const result = stmt.run(chatId, workflowId, userId, score, comment);
  
  return {
    id: result.lastInsertRowid,
    chat_id: chatId,
    workflow_id: workflowId,
    user_id: userId,
    score: score,
    comment: comment,
    created_at: new Date().toISOString()
  };
}

/**
 * Gets feedback for a specific chat
 */
async function getFeedbackByChatId(chatId) {
  const sql = `
    SELECT f.*, u.email, u.first_name, u.last_name
    FROM feedback f
    LEFT JOIN users u ON f.user_id = u.id
    WHERE f.chat_id = ?
    ORDER BY f.created_at DESC
  `;
  
  const stmt = db.prepare(sql);
  return stmt.all(chatId);
}

/**
 * Gets all feedback
 */
async function getAllFeedback() {
  const sql = `
    SELECT f.*, u.email, u.first_name, u.last_name, 
           c.name as chat_name, w.title as workflow_title
    FROM feedback f
    LEFT JOIN users u ON f.user_id = u.id
    LEFT JOIN chats c ON f.chat_id = c.id
    LEFT JOIN workflows w ON f.workflow_id = w.id
    ORDER BY f.created_at DESC
  `;
  
  const stmt = db.prepare(sql);
  return stmt.all();
}

/**
 * Gets feedback statistics (count, average satisfaction)
 */
async function getFeedbackStats() {
  const sql = `
    SELECT 
      COUNT(*) as total_feedback,
      SUM(score) as total_positive,
      ROUND(AVG(score) * 100, 2) as satisfaction_percentage
    FROM feedback
  `;
  
  const stmt = db.prepare(sql);
  const row = stmt.get();
  
  return {
    total_feedback: row.total_feedback || 0,
    total_positive: row.total_positive || 0,
    satisfaction_percentage: row.satisfaction_percentage || 0
  };
}

/**
 * Deletes feedback by ID
 */
async function deleteFeedback(feedbackId) {
  const sql = 'DELETE FROM feedback WHERE id = ?';
  const stmt = db.prepare(sql);
  const result = stmt.run(feedbackId);
  
  return { deleted: result.changes > 0 };
}

module.exports = {
  createFeedback,
  getFeedbackByChatId,
  getAllFeedback,
  getFeedbackStats,
  deleteFeedback
};

