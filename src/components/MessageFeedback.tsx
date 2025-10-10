import React, { useState } from 'react';
import { ThumbsUp, ThumbsDown } from 'lucide-react';

interface MessageFeedbackProps {
  messageId: string;
  chatId: number;
  clerkUserId: string;
  onFeedbackSubmitted?: () => void;
}

const MessageFeedback: React.FC<MessageFeedbackProps> = ({ messageId, chatId, clerkUserId, onFeedbackSubmitted }) => {
  const [selectedScore, setSelectedScore] = useState<number | null>(null);
  const [showCommentBox, setShowCommentBox] = useState(false);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleThumbClick = (score: number) => {
    setSelectedScore(score);
    setShowCommentBox(true);
  };

  const handleSubmit = async () => {
    if (selectedScore === null) return;

    setIsSubmitting(true);

    try {
      const response = await fetch('http://localhost:3001/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: chatId,
          workflow_id: null,
          clerk_user_id: clerkUserId,
          score: selectedScore,
          comment: comment.trim() || null,
          message_id: messageId // Additional field for message-specific feedback
        })
      });

      const data = await response.json();

      if (data.success) {
        setSubmitted(true);
        setShowCommentBox(false);
        if (onFeedbackSubmitted) {
          onFeedbackSubmitted();
        }
        // Reset after a delay
        setTimeout(() => {
          setSubmitted(false);
          setSelectedScore(null);
          setComment('');
        }, 3000);
      } else {
        alert(`Failed to submit feedback: ${data.error}`);
        setIsSubmitting(false);
      }
    } catch (error) {
      console.error('Error submitting feedback:', error);
      alert('Failed to submit feedback. Please try again.');
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setShowCommentBox(false);
    setSelectedScore(null);
    setComment('');
  };

  if (submitted) {
    return (
      <div className="flex items-center gap-1 mt-2 text-xs text-green-600">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
        <span>Thank you!</span>
      </div>
    );
  }

  if (showCommentBox) {
    return (
      <div className="mt-2 bg-gray-50 rounded-lg p-2">
        <div className="mb-2">
          <label htmlFor={`message-feedback-${messageId}`} className="block text-xs font-medium text-gray-700 mb-1">
            {selectedScore === 1 ? 'What did you like?' : 'What could be improved?'} (Optional)
          </label>
          <textarea
            id={`message-feedback-${messageId}`}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your thoughts..."
            className="w-full px-2 py-1 border border-gray-300 rounded text-xs focus:ring-1 focus:ring-blue-500 focus:border-transparent resize-none"
            rows={2}
            disabled={isSubmitting}
          />
        </div>
        <div className="flex gap-1 justify-end">
          <button
            onClick={handleCancel}
            disabled={isSubmitting}
            className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-200 rounded disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {isSubmitting ? '...' : 'Submit'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1 mt-2">
      <span className="text-xs text-gray-500">Rate this response:</span>
      <div className="flex gap-1">
        <button
          onClick={() => handleThumbClick(1)}
          className={`p-1 rounded transition-colors ${
            selectedScore === 1
              ? 'bg-green-100 text-green-600'
              : 'text-gray-400 hover:bg-gray-100 hover:text-green-600'
          }`}
          title="Thumbs up"
        >
          <ThumbsUp className="w-3 h-3" />
        </button>
        <button
          onClick={() => handleThumbClick(0)}
          className={`p-1 rounded transition-colors ${
            selectedScore === 0
              ? 'bg-red-100 text-red-600'
              : 'text-gray-400 hover:bg-gray-100 hover:text-red-600'
          }`}
          title="Thumbs down"
        >
          <ThumbsDown className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};

export default MessageFeedback;
