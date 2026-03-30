import React from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import HomePage from './pages/HomePage';
import Dashboard from './pages/Dashboard';
import AuthCallback from './pages/AuthCallback';
import PostPage from './pages/PostPage';
import ProfilePage from './pages/ProfilePage';
import AdminPage from './pages/AdminPage';
import PollsPage from './pages/PollsPage';
import MemberDirectory from './pages/MemberDirectory';
import RantPage from './pages/RantPage';
import PricingPage from './pages/PricingPage';
import { PaymentSuccess, PaymentCancel } from './pages/PaymentPages';
import './App.css';

// Router component to handle auth callback detection
function AppRouter() {
  const location = useLocation();
  
  // CRITICAL: Check URL fragment for session_id synchronously during render
  // This prevents race conditions by processing new session_id FIRST
  if (location.hash?.includes('session_id=')) {
    return <AuthCallback />;
  }

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/post/:postId" element={<PostPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="/polls" element={<PollsPage />} />
      <Route path="/members" element={<MemberDirectory />} />
      <Route path="/rant" element={<RantPage />} />
      <Route path="/pricing" element={<PricingPage />} />
      <Route path="/payment/success" element={<PaymentSuccess />} />
      <Route path="/payment/cancel" element={<PaymentCancel />} />
    </Routes>
  );
}

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;