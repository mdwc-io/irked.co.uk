import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AuthCallback = () => {
  const navigate = useNavigate();
  const { checkAuth } = useAuth();
  const hasProcessed = useRef(false);

  useEffect(() => {
    // Use ref to prevent double-processing in StrictMode
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const processAuth = async () => {
      const hash = window.location.hash;
      const sessionIdMatch = hash.match(/session_id=([^&]+)/);
      
      if (!sessionIdMatch) {
        // No session_id in URL - redirect to home
        navigate('/', { replace: true });
        return;
      }

      const sessionId = sessionIdMatch[1];
      const API_URL = process.env.REACT_APP_BACKEND_URL;

      try {
        // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
        const response = await fetch(`${API_URL}/api/auth/session?session_id=${sessionId}`, {
          method: 'POST',
          credentials: 'include'
        });

        if (!response.ok) {
          throw new Error('Session exchange failed');
        }

        // Wait for session to be set, then refresh auth state
        await checkAuth();
        
        // Navigate to dashboard
        navigate('/dashboard', { replace: true });
      } catch (error) {
        // Error: Auth callback error: - handled silently
        navigate('/', { replace: true });
      }
    };

    processAuth();
  }, [navigate, checkAuth]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-[#B8860B] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-600 font-sans">Signing you in...</p>
      </div>
    </div>
  );
};

export default AuthCallback;
