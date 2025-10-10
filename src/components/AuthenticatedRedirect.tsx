import React, { useEffect } from 'react';
import { Navigate } from 'react-router-dom';

const AuthenticatedRedirect = () => {
  useEffect(() => {
    // Check if there's a saved prompt, if so redirect to chat
    const savedPrompt = localStorage.getItem('weave-saved-prompt');
    if (savedPrompt) {
      // The prompt will be handled by ChatScreen component
      return;
    }
  }, []);

  // Check if there's a saved prompt
  const savedPrompt = localStorage.getItem('weave-saved-prompt');
  
  // If there's a saved prompt, redirect to chat, otherwise go to home
  return savedPrompt ? <Navigate to="/chat" replace /> : <Navigate to="/home" replace />;
};

export default AuthenticatedRedirect;
