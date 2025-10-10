import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';

const CallbackPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useUser();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Processing connection...');

  useEffect(() => {
    const handleCallback = async () => {
      // Get chatId early for redirect logic
      const chatId = searchParams.get('chat_id');
      const redirectPath = chatId ? `/chat/${chatId}` : '/apps';
      
      try {
        console.log('=== CALLBACK PAGE DEBUG ===');
        console.log('Search params:', Object.fromEntries(searchParams.entries()));
        console.log('User ID:', user?.id);
        console.log('Chat ID from params:', chatId);
        
        const connectionRequestId = searchParams.get('connection_request_id') || searchParams.get('connectionRequestId');
        const connectedAccountId = searchParams.get('connected_account_id');
        const status = searchParams.get('status');
        const error = searchParams.get('error');
        const clerkUserId = searchParams.get('clerk_user_id');
        
        console.log('Connection request ID:', connectionRequestId);
        console.log('Connected account ID:', connectedAccountId);
        console.log('Status:', status);
        console.log('Error:', error);
        console.log('Clerk user ID:', clerkUserId);
        console.log('Redirect path:', redirectPath);
        
        if (error) {
          setStatus('error');
          setMessage(`Connection failed: ${error}`);
          setTimeout(() => {
            navigate(redirectPath);
          }, 3000);
          return;
        }

        // Handle failed status from Composio
        if (status === 'failed') {
          setStatus('error');
          setMessage('Connection failed. Please try again.');
          setTimeout(() => {
            navigate(redirectPath);
          }, 3000);
          return;
        }

        if (!user?.id) {
          setStatus('error');
          setMessage('User not authenticated');
          setTimeout(() => {
            navigate(redirectPath);
          }, 3000);
          return;
        }

        // If we have a connected_account_id, the connection is already complete
        if (connectedAccountId && status === 'success') {
          console.log('Connection already complete, saving to database...');
          
          // Call our backend to save the connected account
          const response = await fetch(`http://localhost:3001/api/oauth/callback?connected_account_id=${connectedAccountId}&clerk_user_id=${user.id}`, {
            method: 'GET',
            headers: {
              'Accept': 'application/json'
            }
          });
          
          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to save connected account');
          }
          
          setStatus('success');
          setMessage('App connected successfully!');
          
          // Set flag to trigger refresh in chat
          if (chatId) {
            sessionStorage.setItem('app-just-connected', 'true');
          }
          
          // Redirect back to chat or apps page
          setTimeout(() => {
            navigate(redirectPath);
          }, 2000);
          return;
        }

        // If we have a connection_request_id, wait for the connection
        if (connectionRequestId) {
          console.log('Waiting for connection to complete...');
          
          const response = await fetch(`http://localhost:3001/api/oauth/callback?connection_request_id=${connectionRequestId}&clerk_user_id=${user.id}`, {
            method: 'GET',
            headers: {
              'Accept': 'application/json'
            }
          });

          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to complete connection');
          }

          // If we get here, the backend handled the redirect
          setStatus('success');
          setMessage('App connected successfully!');
          
          // Set flag to trigger refresh in chat
          if (chatId) {
            sessionStorage.setItem('app-just-connected', 'true');
          }
          
          // Redirect back to chat or apps page
          setTimeout(() => {
            navigate(redirectPath);
          }, 2000);
        }

      } catch (error) {
        console.error('Error handling callback:', error);
        setStatus('error');
        setMessage(error instanceof Error ? error.message : 'Connection failed');
        
        // Still redirect back to chat or apps even on error
        setTimeout(() => {
          navigate(redirectPath);
        }, 3000);
      }
    };

    handleCallback();
  }, [searchParams, user?.id, navigate]);

  return (
    <div className="min-h-screen bg-[#F8F8F8] flex items-center justify-center">
      <div className="bg-white rounded-xl p-8 max-w-md w-full mx-4 text-center shadow-lg">
        <div className="mb-6">
          {status === 'loading' && (
            <Loader2 className="w-16 h-16 text-blue-500 animate-spin mx-auto" />
          )}
          {status === 'success' && (
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto" />
          )}
          {status === 'error' && (
            <XCircle className="w-16 h-16 text-red-500 mx-auto" />
          )}
        </div>
        
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          {status === 'loading' && 'Connecting App...'}
          {status === 'success' && 'Connection Successful!'}
          {status === 'error' && 'Connection Failed'}
        </h2>
        
        <p className="text-gray-600 mb-6">{message}</p>
        
        {status === 'loading' && (
          <div className="text-sm text-gray-500">
            Please wait while we complete your app connection...
          </div>
        )}
        
        {status === 'success' && (
          <div className="text-sm text-gray-500">
            {searchParams.get('chat_id') ? 'Redirecting you back to your chat...' : 'Redirecting you to your apps...'}
          </div>
        )}
        
        {status === 'error' && (
          <button
            onClick={() => {
              const chatId = searchParams.get('chat_id');
              navigate(chatId ? `/chat/${chatId}` : '/marketplace');
            }}
            className="px-6 py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors"
          >
            {searchParams.get('chat_id') ? 'Back to Chat' : 'Back to Marketplace'}
          </button>
        )}
      </div>
    </div>
  );
};

export default CallbackPage;
