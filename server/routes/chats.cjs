const express = require('express');
const router = express.Router();

// Import chat and user services
const {
  createChat,
  getChatById,
  getChatsByUserId,
  updateChatName,
  deleteChat,
  createChatMessage,
  getChatMessagesByChatId,
  updateMessageStatus,
  updateMessageContent,
  getRecentChatsWithMessageCount
} = require('../../src/database/chatService.cjs');
const {
  getUserByClerkId
} = require('../../src/database/userService.cjs');
const {
  generateChatName
} = require('../../src/services/chatNamingService.cjs');
const {
  getConnectedAccountsByUserId
} = require('../../src/database/connectedAccountService.cjs');

// Get all chats for a user
router.get('/api/users/:clerk_user_id/chats', async (req, res) => {
  try {
    const { clerk_user_id } = req.params;
    
    // Get user from our database
    const user = await getUserByClerkId(clerk_user_id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const chats = await getRecentChatsWithMessageCount(user.id, 20);
    res.json({ chats, total: chats.length });
  } catch (error) {
    console.error('Error fetching chats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a new chat
router.post('/api/users/:clerk_user_id/chats', async (req, res) => {
  try {
    const { clerk_user_id } = req.params;
    const { name, initialMessage } = req.body;
    
    // Get user from our database
    const user = await getUserByClerkId(clerk_user_id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Generate chat name if not provided
    let chatName = name;
    if (!chatName && initialMessage) {
      try {
        chatName = await generateChatName(initialMessage);
      } catch (error) {
        console.error('Error generating chat name:', error);
        chatName = 'New Chat';
      }
    }
    
    if (!chatName) {
      chatName = 'New Chat';
    }
    
    const chat = await createChat(user.id, chatName);
    res.status(201).json(chat);
  } catch (error) {
    console.error('Error creating chat:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get a specific chat with messages
router.get('/api/chats/:chatId', async (req, res) => {
  try {
    const { chatId } = req.params;
    
    const chat = await getChatById(chatId);
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' });
    }
    
    let messages = await getChatMessagesByChatId(chatId);
    
    console.log('=== LOADING CHAT ===');
    console.log('Chat ID:', chatId);
    console.log('Number of messages:', messages.length);
    
    // Get connected accounts for the user to re-check app connections
    const connectedAccounts = await getConnectedAccountsByUserId(chat.user_id);
    const connectedSlugs = connectedAccounts.map(acc => acc.toolkit_slug.toLowerCase());
    console.log('User connected apps:', connectedSlugs);
    
    // Re-evaluate workflow messages to check if apps are now connected
    messages = messages.map((msg) => {
      if (msg.workflowData && msg.unconnectedApps && Array.isArray(msg.unconnectedApps)) {
        console.log(`Message ${msg.id} has workflow with unconnected apps:`, msg.unconnectedApps);
        
        // Check which apps are still unconnected
        const stillUnconnected = msg.unconnectedApps.filter(appSlug => 
          !connectedSlugs.includes(appSlug.toLowerCase())
        );
        
        // Check which apps are now connected
        const nowConnected = msg.unconnectedApps.filter(appSlug => 
          connectedSlugs.includes(appSlug.toLowerCase())
        );
        
        console.log('Still unconnected:', stillUnconnected);
        console.log('Now connected:', nowConnected);
        
        // Update the message fields
        const updatedMsg = { ...msg };
        updatedMsg.unconnectedApps = stillUnconnected;
        updatedMsg.needsAppConnection = stillUnconnected.length > 0;
        
        // Update connected apps list
        if (msg.connectedApps) {
          updatedMsg.connectedApps = [...msg.connectedApps, ...nowConnected];
        } else {
          updatedMsg.connectedApps = nowConnected;
        }
        
        // Update content message if all apps are now connected
        if (stillUnconnected.length === 0 && msg.needsAppConnection) {
          updatedMsg.content = '✨ **Workflow Generated Successfully!**\n\nYour workflow is ready to be created. Review the details below and fill in any required information.';
        }
        
        console.log(`Updated message ${msg.id}:`, {
          needsAppConnection: updatedMsg.needsAppConnection,
          unconnectedApps: updatedMsg.unconnectedApps,
          connectedApps: updatedMsg.connectedApps
        });
        
        return updatedMsg;
      }
      return msg;
    });
    
    messages.forEach((msg, idx) => {
      console.log(`Message ${idx} (ID: ${msg.id}):`, {
        type: msg.type,
        hasMetadata: !!msg.metadata,
        needsAppConnection: msg.needsAppConnection,
        unconnectedApps: msg.unconnectedApps
      });
    });
    
    res.json({
      chat,
      messages
    });
  } catch (error) {
    console.error('Error fetching chat:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update chat name
router.put('/api/chats/:chatId', async (req, res) => {
  try {
    const { chatId } = req.params;
    const { name } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Chat name is required' });
    }
    
    const updatedChat = await updateChatName(chatId, name);
    if (!updatedChat) {
      return res.status(404).json({ error: 'Chat not found' });
    }
    
    res.json(updatedChat);
  } catch (error) {
    console.error('Error updating chat:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete a chat
router.delete('/api/chats/:chatId', async (req, res) => {
  try {
    const { chatId } = req.params;
    
    const deleted = await deleteChat(chatId);
    if (!deleted) {
      return res.status(404).json({ error: 'Chat not found' });
    }
    
    res.json({ success: true, message: 'Chat deleted successfully' });
  } catch (error) {
    console.error('Error deleting chat:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a new message in a chat
router.post('/api/chats/:chatId/messages', async (req, res) => {
  try {
    const { chatId } = req.params;
    const { type, content, status = 'complete', files, selected_apps, needsAppConnection, unconnectedApps, connectedApps, workflowData } = req.body;
    
    console.log('=== CREATE MESSAGE REQUEST ===');
    console.log('Chat ID:', chatId);
    console.log('Type:', type);
    console.log('Content length:', content ? content.length : 0);
    console.log('Content preview:', content ? content.substring(0, 50) : 'EMPTY');
    console.log('Has selected_apps:', !!selected_apps);
    console.log('needsAppConnection:', needsAppConnection);
    console.log('unconnectedApps:', unconnectedApps);
    
    if (!type) {
      console.error('❌ Missing type field');
      return res.status(400).json({ error: 'Message type is required' });
    }
    
    if (!content || content.trim() === '') {
      console.error('❌ Missing or empty content field');
      return res.status(400).json({ error: 'Message content is required and cannot be empty' });
    }
    
    if (!['user', 'agent'].includes(type)) {
      console.error('❌ Invalid type:', type);
      return res.status(400).json({ error: 'Message type must be "user" or "agent"' });
    }
    
    // Build metadata object for additional fields
    const metadata = {};
    if (selected_apps) metadata.selected_apps = selected_apps;
    if (needsAppConnection !== undefined) metadata.needsAppConnection = needsAppConnection;
    if (unconnectedApps) metadata.unconnectedApps = unconnectedApps;
    if (connectedApps) metadata.connectedApps = connectedApps;
    if (workflowData) metadata.workflowData = workflowData;
    
    console.log('Metadata to save:', metadata);
    console.log('Metadata keys count:', Object.keys(metadata).length);
    
    const message = await createChatMessage(chatId, type, content, status, files, Object.keys(metadata).length > 0 ? metadata : null);
    console.log('Message created with ID:', message.id);
    
    res.status(201).json(message);
  } catch (error) {
    console.error('Error creating message:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update message status (for streaming)
router.put('/api/messages/:messageId/status', async (req, res) => {
  try {
    const { messageId } = req.params;
    const { status } = req.body;
    
    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }
    
    if (!['pending', 'running', 'complete', 'error'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    
    const message = await updateMessageStatus(messageId, status);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }
    
    res.json(message);
  } catch (error) {
    console.error('Error updating message status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update message content (for streaming)
router.put('/api/messages/:messageId/content', async (req, res) => {
  try {
    const { messageId } = req.params;
    const { content } = req.body;
    
    if (content === undefined) {
      return res.status(400).json({ error: 'Content is required' });
    }
    
    const message = await updateMessageContent(messageId, content);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }
    
    res.json(message);
  } catch (error) {
    console.error('Error updating message content:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
