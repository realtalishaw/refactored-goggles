const db = require('./db.cjs');

// Create a new chat
const createChat = (userId, name) => {
  const stmt = db.prepare(`
    INSERT INTO chats (user_id, name)
    VALUES (?, ?)
  `);
  
  const result = stmt.run(userId, name);
  return getChatById(result.lastInsertRowid);
};

// Get chat by ID
const getChatById = (id) => {
  const stmt = db.prepare(`
    SELECT * FROM chats WHERE id = ?
  `);
  
  return stmt.get(id);
};

// Get all chats for a user, ordered by most recent
const getChatsByUserId = (userId) => {
  const stmt = db.prepare(`
    SELECT * FROM chats 
    WHERE user_id = ? 
    ORDER BY updated_at DESC
  `);
  
  return stmt.all(userId);
};

// Update chat name
const updateChatName = (id, name) => {
  const stmt = db.prepare(`
    UPDATE chats SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `);
  
  const result = stmt.run(name, id);
  return result.changes > 0 ? getChatById(id) : null;
};

// Delete a chat
const deleteChat = (id) => {
  const stmt = db.prepare(`
    DELETE FROM chats WHERE id = ?
  `);
  
  const result = stmt.run(id);
  return result.changes > 0;
};

// Create a new chat message
const createChatMessage = (chatId, type, content, status = 'complete', files = null, metadata = null) => {
  const stmt = db.prepare(`
    INSERT INTO chat_messages (chat_id, type, content, status, files, metadata)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  
  const filesJson = files ? JSON.stringify(files) : null;
  const metadataJson = metadata ? JSON.stringify(metadata) : null;
  const result = stmt.run(chatId, type, content, status, filesJson, metadataJson);
  
  // Update chat's updated_at timestamp
  const updateChatStmt = db.prepare(`
    UPDATE chats SET updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `);
  updateChatStmt.run(chatId);
  
  return getChatMessageById(result.lastInsertRowid);
};

// Get chat message by ID
const getChatMessageById = (id) => {
  const stmt = db.prepare(`
    SELECT * FROM chat_messages WHERE id = ?
  `);
  
  const message = stmt.get(id);
  if (message && message.files) {
    try {
      message.files = JSON.parse(message.files);
    } catch (e) {
      message.files = null;
    }
  }
  return message;
};

// Get all messages for a chat, ordered by creation time
const getChatMessagesByChatId = (chatId) => {
  const stmt = db.prepare(`
    SELECT * FROM chat_messages 
    WHERE chat_id = ? 
    ORDER BY created_at ASC
  `);
  
  const messages = stmt.all(chatId);
  
  // Parse files and metadata JSON for each message
  return messages.map(message => {
    if (message.files) {
      try {
        message.files = JSON.parse(message.files);
      } catch (e) {
        message.files = null;
      }
    }
    if (message.metadata) {
      try {
        const metadata = JSON.parse(message.metadata);
        // Merge metadata fields into the message object
        Object.assign(message, metadata);
      } catch (e) {
        // Ignore parse errors
      }
    }
    return message;
  });
};

// Update message status
const updateMessageStatus = (id, status) => {
  const stmt = db.prepare(`
    UPDATE chat_messages SET status = ? WHERE id = ?
  `);
  
  const result = stmt.run(status, id);
  return result.changes > 0 ? getChatMessageById(id) : null;
};

// Update message content (for streaming)
const updateMessageContent = (id, content) => {
  const stmt = db.prepare(`
    UPDATE chat_messages SET content = ? WHERE id = ?
  `);
  
  const result = stmt.run(content, id);
  return result.changes > 0 ? getChatMessageById(id) : null;
};

// Get recent chats with message count
const getRecentChatsWithMessageCount = (userId, limit = 10) => {
  const stmt = db.prepare(`
    SELECT 
      c.*,
      COUNT(cm.id) as message_count,
      MAX(cm.created_at) as last_message_at
    FROM chats c
    LEFT JOIN chat_messages cm ON c.id = cm.chat_id
    WHERE c.user_id = ?
    GROUP BY c.id
    ORDER BY c.updated_at DESC
    LIMIT ?
  `);
  
  return stmt.all(userId, limit);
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
