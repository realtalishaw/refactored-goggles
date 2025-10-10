import React, { useState } from 'react';
import { ThumbsUp, ThumbsDown } from 'lucide-react';

interface FeedbackPanelProps {
  chatId: number;
  clerkUserId: string;
  onFeedbackSubmitted?: () => void;
}

const FeedbackPanel: React.FC<FeedbackPanelProps> = ({ chatId, clerkUserId, onFeedbackSubmitted }) => {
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
          clerk_user_id: clerkUserId,
          score: selectedScore,
          comment: comment.trim() || null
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
      <div className="border-t border-gray-200 bg-green-50 p-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex items-center justify-center gap-2 text-green-700">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span className="font-medium">Thank you for your feedback!</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border-t border-gray-200 bg-gray-50 p-4">
      <div className="max-w-4xl mx-auto">
        {!showCommentBox ? (
          <div className="flex items-center justify-center gap-4">
            <span className="text-sm text-gray-600 font-medium">How was this conversation?</span>
            <div className="flex gap-2">
              <button
                onClick={() => handleThumbClick(1)}
                className={`p-2 rounded-lg border transition-all ${
                  selectedScore === 1
                    ? 'bg-green-100 border-green-500 text-green-700'
                    : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50 hover:border-gray-400'
                }`}
                title="Thumbs up"
              >
                <ThumbsUp className="w-5 h-5" />
              </button>
              <button
                onClick={() => handleThumbClick(0)}
                className={`p-2 rounded-lg border transition-all ${
                  selectedScore === 0
                    ? 'bg-red-100 border-red-500 text-red-700'
                    : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50 hover:border-gray-400'
                }`}
                title="Thumbs down"
              >
                <ThumbsDown className="w-5 h-5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-gray-300 p-4">
            <div className="mb-3">
              <label htmlFor="feedback-comment" className="block text-sm font-medium text-gray-700 mb-2">
                {selectedScore === 1 ? 'What did you like?' : 'What could be improved?'} (Optional)
              </label>
              <textarea
                id="feedback-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your thoughts..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                rows={3}
                disabled={isSubmitting}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={handleCancel}
                disabled={isSubmitting}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Submitting...
                  </>
                ) : (
                  'Submit Feedback'
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FeedbackPanel;

