// Simple chat naming service - no AI needed for now
const generateChatName = async (firstMessage) => {
  try {
    // Simple logic to create a name from the first message
    const words = firstMessage.split(' ').slice(0, 4); // Take first 4 words
    const title = words.join(' ');
    return title || 'New Chat';
  } catch (error) {
    console.error('Error generating chat name:', error);
    return 'New Chat';
  }
};

const generateChatNameFromMessages = async (messages) => {
  try {
    if (messages && messages.length > 0) {
      const firstMessage = messages[0];
      return await generateChatName(firstMessage.content);
    }
    return 'New Chat';
  } catch (error) {
    console.error('Error generating chat name from messages:', error);
    return 'New Chat';
  }
};

module.exports = {
  generateChatName,
  generateChatNameFromMessages
};
