import React, { useState } from 'react';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { newsletterApi } from '../services/api';
import { Mail, Loader2, CheckCircle, AlertCircle } from 'lucide-react';

const NewsletterSignup = ({ variant = 'default' }) => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle, loading, success, error
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    setStatus('loading');
    try {
      const result = await newsletterApi.subscribe(email);
      setStatus('success');
      setMessage(result.message);
      setEmail('');
    } catch (err) {
      setStatus('error');
      setMessage('Something went wrong. Please try again.');
    }
  };

  // Compact inline version for footer
  if (variant === 'compact') {
    return (
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          type="email"
          placeholder="your@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 font-sans h-9"
          disabled={status === 'loading' || status === 'success'}
          data-testid="newsletter-email-compact"
        />
        <Button
          type="submit"
          size="sm"
          disabled={status === 'loading' || status === 'success'}
          className="bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
          data-testid="newsletter-submit-compact"
        >
          {status === 'loading' ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : status === 'success' ? (
            <CheckCircle className="w-4 h-4" />
          ) : (
            <Mail className="w-4 h-4" />
          )}
        </Button>
      </form>
    );
  }

  // Full card version
  return (
    <Card className="border-2 p-6 bg-gradient-to-br from-gray-50 to-white">
      <div className="text-center mb-4">
        <div className="w-12 h-12 bg-[#B8860B]/10 rounded-full flex items-center justify-center mx-auto mb-3">
          <Mail className="w-6 h-6 text-[#B8860B]" />
        </div>
        <h3 className="text-xl font-bold text-gray-900 font-sans">Never miss a rant</h3>
        <p className="text-gray-600 font-serif text-sm mt-1">
          Get the latest posts delivered straight to your inbox.
        </p>
      </div>

      {status === 'success' ? (
        <div className="flex items-center justify-center gap-2 text-green-600 py-4">
          <CheckCircle className="w-5 h-5" />
          <span className="font-sans">{message}</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="font-sans"
            disabled={status === 'loading'}
            data-testid="newsletter-email"
          />
          <Button
            type="submit"
            className="w-full bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
            disabled={status === 'loading'}
            data-testid="newsletter-submit"
          >
            {status === 'loading' ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Subscribing...
              </>
            ) : (
              'Subscribe'
            )}
          </Button>
          {status === 'error' && (
            <div className="flex items-center gap-2 text-red-600 text-sm">
              <AlertCircle className="w-4 h-4" />
              <span className="font-sans">{message}</span>
            </div>
          )}
          <p className="text-xs text-gray-500 text-center font-sans">
            No spam, unsubscribe anytime.
          </p>
        </form>
      )}
    </Card>
  );
};

export default NewsletterSignup;
