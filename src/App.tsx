
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { SignedIn, SignedOut } from '@clerk/clerk-react';
import LandingPage from './pages/LandingPage';
import SignInPage from './pages/SignInPage';
import SignUpPage from './pages/SignUpPage';
import SignedInHome from './pages/SignedInHome';
import ChatScreen from './pages/ChatScreen';
import AppsPage from './pages/AppsPage';
import MarketplacePage from './pages/MarketplacePage';
import ActivityLogsPage from './pages/ActivityLogsPage';
import MyThreadsPage from './pages/MyThreadsPage';
import AdminPage from './pages/AdminPage';
import CallbackPage from './pages/CallbackPage';
import WorkflowPage from './pages/WorkflowPage';
import AuthenticatedRedirect from './components/AuthenticatedRedirect';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-[#F8F8F8]">
        <Routes>
          {/* Public routes */}
          <Route 
            path="/" 
            element={
              <>
                <SignedIn>
                  <Navigate to="/home" replace />
                </SignedIn>
                <SignedOut>
                  <LandingPage />
                </SignedOut>
              </>
            } 
          />
              <Route
                path="/signin"
                element={
                  <>
                    <SignedIn>
                      <AuthenticatedRedirect />
                    </SignedIn>
                    <SignedOut>
                      <SignInPage />
                    </SignedOut>
                  </>
                }
              />
              <Route
                path="/signup"
                element={
                  <>
                    <SignedIn>
                      <AuthenticatedRedirect />
                    </SignedIn>
                    <SignedOut>
                      <SignUpPage />
                    </SignedOut>
                  </>
                }
              />

          {/* Protected routes */}
          <Route 
            path="/home" 
            element={
              <>
                <SignedIn>
                  <SignedInHome />
                </SignedIn>
                <SignedOut>
                  <Navigate to="/signin" replace />
                </SignedOut>
              </>
            } 
          />
          <Route 
            path="/chat" 
            element={
              <>
                <SignedIn>
                  <ChatScreen />
                </SignedIn>
                <SignedOut>
                  <Navigate to="/signin" replace />
                </SignedOut>
              </>
            } 
          />
          <Route 
            path="/chat/:chatId" 
            element={
              <>
                <SignedIn>
                  <ChatScreen />
                </SignedIn>
                <SignedOut>
                  <Navigate to="/signin" replace />
                </SignedOut>
              </>
            } 
          />
          <Route 
            path="/apps" 
            element={
              <>
                <SignedIn>
                  <AppsPage />
                </SignedIn>
                <SignedOut>
                  <Navigate to="/signin" replace />
                </SignedOut>
              </>
            } 
          />
          <Route 
            path="/marketplace" 
            element={
              <>
                <SignedIn>
                  <MarketplacePage />
                </SignedIn>
                <SignedOut>
                  <Navigate to="/signin" replace />
                </SignedOut>
              </>
            } 
          />
          <Route 
            path="/activity" 
            element={
              <>
                <SignedIn>
                  <ActivityLogsPage />
                </SignedIn>
                <SignedOut>
                  <Navigate to="/signin" replace />
                </SignedOut>
              </>
            } 
          />
          <Route 
            path="/threads" 
            element={
              <>
                <SignedIn>
                  <MyThreadsPage />
                </SignedIn>
                <SignedOut>
                  <Navigate to="/signin" replace />
                </SignedOut>
              </>
            } 
          />
          <Route 
            path="/admin" 
            element={
              <>
                <SignedIn>
                  <AdminPage />
                </SignedIn>
                <SignedOut>
                  <Navigate to="/signin" replace />
                </SignedOut>
              </>
            } 
          />
          <Route 
            path="/callback" 
            element={
              <>
                <SignedIn>
                  <CallbackPage />
                </SignedIn>
                <SignedOut>
                  <Navigate to="/signin" replace />
                </SignedOut>
              </>
            } 
          />
          <Route 
            path="/workflow/:workflowId" 
            element={
              <>
                <SignedIn>
                  <WorkflowPage />
                </SignedIn>
                <SignedOut>
                  <Navigate to="/signin" replace />
                </SignedOut>
              </>
            } 
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;