import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Mail, Lock, Loader2, AlertCircle, LogIn, UserPlus, User } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const LoginModal = ({ isOpen, onClose, onSuccess }) => {
  const [mode, setMode] = useState('login'); // 'login' or 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setName('');
    setError('');
    setSuccess('');
  };

  const handleModeSwitch = (newMode) => {
    setMode(newMode);
    resetForm();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (mode === 'signup') {
        // Validate passwords match
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match');
        }
        if (password.length < 8) {
          throw new Error('Password must be at least 8 characters');
        }
        if (!name.trim()) {
          throw new Error('Please enter your name');
        }

        // Register
        const response = await fetch(`${API_URL}/api/auth/register`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({ email, password, name: name.trim() }),
        });

        if (!response.ok) {
          let errorMsg = 'Registration failed';
          try {
            const data = await response.json();
            errorMsg = data.detail || errorMsg;
          } catch {
            // Ignore JSON parse errors - use default message
          }
          throw new Error(errorMsg);
        }

        // Auto-login after registration
        if (onSuccess) {
          try {
            await onSuccess();
          } catch {
            // Callback error - still consider registration successful
          }
        }
        onClose();
      } else {
        // Login
        const response = await fetch(`${API_URL}/api/auth/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({ email, password }),
        });

        if (!response.ok) {
          let errorMsg = 'Invalid email or password';
          try {
            const data = await response.json();
            errorMsg = data.detail || errorMsg;
          } catch {
            // Ignore JSON parse errors - use default message
          }
          throw new Error(errorMsg);
        }

        // Get the session token from response and store in localStorage as backup
        const data = await response.json();
        if (data.session_token) {
          localStorage.setItem('session_token', data.session_token);
          // Small delay to ensure localStorage is committed
          await new Promise(resolve => setTimeout(resolve, 100));
        }

        // Success - refresh auth state
        if (onSuccess) {
          try {
            await onSuccess();
          } catch {
            // Callback error - still consider login successful
          }
        }
        onClose();
      }
    } catch (err) {
      // Extract only the message string to avoid non-cloneable objects
      const errorMessage = typeof err === 'string' 
        ? err 
        : (err?.message || 'Something went wrong');
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    const redirectUrl = window.location.origin + '/dashboard';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-sans text-xl">
            {mode === 'login' ? 'Sign in' : 'Create account'}
          </DialogTitle>
          <DialogDescription className="font-serif">
            {mode === 'login' 
              ? 'Sign in to your account to continue' 
              : 'Join the community and start ranting'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-4">
          {/* Google Sign In */}
          <Button
            type="button"
            variant="outline"
            className="w-full font-sans"
            onClick={handleGoogleLogin}
          >
            <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continue with Google
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-gray-500 font-sans">Or continue with email</span>
            </div>
          </div>

          {/* Email/Password Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span className="text-sm font-sans">{error}</span>
              </div>
            )}
            {success && (
              <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg">
                <span className="text-sm font-sans">{success}</span>
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <Label className="font-sans">Name</Label>
                <div className="relative mt-1">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="pl-10 font-sans"
                    required
                    data-testid="signup-name-input"
                  />
                </div>
              </div>
            )}

            <div>
              <Label className="font-sans">Email</Label>
              <div className="relative mt-1">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="pl-10 font-sans"
                  required
                  data-testid="login-email-input"
                />
              </div>
            </div>

            <div>
              <Label className="font-sans">Password</Label>
              <div className="relative mt-1">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pl-10 font-sans"
                  required
                  data-testid="login-password-input"
                />
              </div>
              {mode === 'signup' && (
                <p className="text-xs text-gray-500 mt-1 font-sans">Minimum 8 characters</p>
              )}
            </div>

            {mode === 'signup' && (
              <div>
                <Label className="font-sans">Confirm password</Label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-10 font-sans"
                    required
                    data-testid="signup-confirm-password-input"
                  />
                </div>
              </div>
            )}

            <Button
              type="submit"
              className="w-full bg-gray-600 hover:bg-gray-900 text-white font-sans"
              disabled={loading}
              data-testid="login-submit-button"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                </>
              ) : (
                <>
                  {mode === 'login' ? (
                    <>
                      <LogIn className="w-4 h-4 mr-2" />
                      Sign in
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4 mr-2" />
                      Create account
                    </>
                  )}
                </>
              )}
            </Button>
          </form>

          <div className="text-center">
            {mode === 'login' ? (
              <p className="text-sm text-gray-600 font-sans">
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => handleModeSwitch('signup')}
                  className="text-[#B8860B] hover:text-[#8B6914] font-semibold"
                >
                  Sign up
                </button>
              </p>
            ) : (
              <p className="text-sm text-gray-600 font-sans">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => handleModeSwitch('login')}
                  className="text-[#B8860B] hover:text-[#8B6914] font-semibold"
                >
                  Sign in
                </button>
              </p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default LoginModal;
