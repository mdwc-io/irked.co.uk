import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { postsApi } from '../services/api';
import { 
  Send, Loader2, Sparkles, AlertCircle, CheckCircle, 
  FileText, Clock, Eye, EyeOff
} from 'lucide-react';

// Constants
const REDIRECT_DELAY_SHORT = 1500;
const REDIRECT_DELAY_LONG = 2000;
const MIN_CONTENT_LENGTH = 50;

const RantPage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading, login } = useAuth();
  
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [charCount, setCharCount] = useState(0);
  const [wordCount, setWordCount] = useState(0);
  const [saveAsDraft, setSaveAsDraft] = useState(false);

  const categories = [
    'Rants & vents',
    'Life observations', 
    'Unpopular opinions',
    'Personal stories'
  ];

  const isAuthorOrAdmin = user?.role === 'author' || user?.role === 'admin';

  useEffect(() => {
    // Update word and character count
    setCharCount(content.length);
    setWordCount(content.trim() ? content.trim().split(/\s+/).length : 0);
  }, [content]);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!title.trim()) {
      setError('Give your rant a title');
      return;
    }

    if (!content.trim()) {
      setError('You need to actually write something');
      return;
    }

    if (content.trim().length < MIN_CONTENT_LENGTH) {
      setError('Come on, rant a bit more! (minimum 50 characters)');
      return;
    }

    if (!category) {
      setError('Pick a category');
      return;
    }

    setIsSubmitting(true);

    try {
      const postData = {
        title: title.trim(),
        excerpt: content.trim().substring(0, 150) + (content.length > 150 ? '...' : ''),
        content: content.trim(),
        category,
        tags: tags.split(',').map(t => t.trim()).filter(t => t),
        is_premium: false,
        submit_for_review: !saveAsDraft && user?.role !== 'admin'
      };

      const created = await postsApi.create(postData);
      
      if (user?.role === 'admin') {
        setSuccess('Rant published! Redirecting...');
        setTimeout(() => navigate(`/post/${created.post_id}`), REDIRECT_DELAY_SHORT);
      } else if (user?.role === 'author') {
        if (saveAsDraft) {
          setSuccess('Saved as draft! You can find it in your dashboard.');
        } else {
          setSuccess('Rant submitted for review! We\'ll notify you when it\'s live.');
        }
        setTimeout(() => navigate('/dashboard'), REDIRECT_DELAY_LONG);
      } else {
        setSuccess('Rant submitted! Once approved, it\'ll be live for everyone to see.');
        setTimeout(() => navigate('/'), REDIRECT_DELAY_LONG);
      }
    } catch (err) {
      const errorMessage = err.message || 'Failed to submit rant. Try again?';
      // Check if the error is about not being an author
      if (errorMessage.includes('authors and admins') || errorMessage.includes('403')) {
        setError('You need to be an author to create posts. Apply to become an author from your dashboard!');
      } else {
        setError(errorMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [title, content, category, tags, saveAsDraft, user?.role, navigate]);

  // Show login prompt if not authenticated
  if (!authLoading && !isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="pt-24 pb-16 px-6">
          <div className="max-w-2xl mx-auto text-center">
            <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Sparkles className="w-10 h-10 text-amber-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-4 font-sans">Ready to rant?</h1>
            <p className="text-gray-600 mb-8 font-serif text-lg">
              Sign in to share your thoughts, frustrations, and observations with the world.
            </p>
            <Button 
              onClick={login}
              className="bg-gray-600 hover:bg-gray-900 text-white font-sans px-8 py-3"
              data-testid="rant-login-button"
            >
              Sign in to start ranting
            </Button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  // Loading state
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-amber-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="pt-24 pb-16 px-6">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2 font-sans">
              Let it out
            </h1>
            <p className="text-gray-600 font-serif">
              {isAuthorOrAdmin 
                ? "Share your thoughts with the community" 
                : "Write your rant and we'll review it for publishing"}
            </p>
          </div>

          {/* Status Badge */}
          <div className="flex justify-center mb-6">
            <Badge className={`font-sans ${
              user?.role === 'admin' 
                ? 'bg-purple-100 text-purple-700' 
                : user?.role === 'author'
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-gray-100 text-gray-700'
            }`}>
              {user?.role === 'admin' 
                ? 'Admin - Posts publish immediately' 
                : user?.role === 'author'
                  ? 'Author - Posts go to review'
                  : 'Your rant will be reviewed before publishing'}
            </Badge>
          </div>

          {/* Form */}
          <Card className="border-2" data-testid="rant-form">
            <CardContent className="pt-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Error/Success Messages */}
                {error && (
                  <div className="flex items-center gap-2 text-red-600 bg-red-50 p-4 rounded-lg">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <span className="font-sans text-sm">{error}</span>
                  </div>
                )}
                {success && (
                  <div className="flex items-center gap-2 text-green-600 bg-green-50 p-4 rounded-lg">
                    <CheckCircle className="w-5 h-5 flex-shrink-0" />
                    <span className="font-sans text-sm">{success}</span>
                  </div>
                )}

                {/* Title */}
                <div>
                  <Label className="font-sans text-base font-medium">Title</Label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="What's this rant about?"
                    className="mt-2 text-lg font-sans"
                    maxLength={200}
                    data-testid="rant-title-input"
                  />
                  <p className="text-xs text-gray-500 mt-1 font-sans text-right">
                    {title.length}/200
                  </p>
                </div>

                {/* Category */}
                <div>
                  <Label className="font-sans text-base font-medium">Category</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger className="mt-2" data-testid="rant-category-select">
                      <SelectValue placeholder="Pick a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat} value={cat} className="font-sans">
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Content */}
                <div>
                  <Label className="font-sans text-base font-medium">Your rant</Label>
                  <Textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Go ahead, let it all out..."
                    className="mt-2 min-h-[300px] text-base font-serif leading-relaxed resize-y"
                    data-testid="rant-content-input"
                  />
                  <div className="flex justify-between mt-2">
                    <p className="text-xs text-gray-500 font-sans">
                      {wordCount} words • {charCount} characters
                    </p>
                    <p className="text-xs text-gray-500 font-sans">
                      {Math.ceil(wordCount / 200)} min read
                    </p>
                  </div>
                </div>

                {/* Tags */}
                <div>
                  <Label className="font-sans text-base font-medium">
                    Tags <span className="text-gray-400 font-normal">(optional)</span>
                  </Label>
                  <Input
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="work, life, tech (comma-separated)"
                    className="mt-2 font-sans"
                    data-testid="rant-tags-input"
                  />
                </div>

                {/* Submit Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                  {isAuthorOrAdmin && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setSaveAsDraft(true);
                        setTimeout(() => document.querySelector('form').requestSubmit(), 0);
                      }}
                      disabled={isSubmitting}
                      className="font-sans flex-1"
                      data-testid="rant-draft-button"
                    >
                      <EyeOff className="w-4 h-4 mr-2" />
                      Save as draft
                    </Button>
                  )}
                  <Button
                    type="submit"
                    onClick={() => setSaveAsDraft(false)}
                    disabled={isSubmitting}
                    className="bg-gray-600 hover:bg-gray-900 text-white font-sans flex-1"
                    data-testid="rant-submit-button"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        {user?.role === 'admin' ? 'Publish rant' : 'Submit rant'}
                      </>
                    )}
                  </Button>
                </div>

                {/* Helper Text */}
                <p className="text-center text-xs text-gray-500 font-sans">
                  {user?.role === 'admin' 
                    ? 'Your rant will be published immediately' 
                    : 'Your rant will be reviewed by our team before publishing'}
                </p>
              </form>
            </CardContent>
          </Card>

          {/* Tips */}
          <div className="mt-8 p-4 bg-amber-50 rounded-lg border border-amber-200">
            <h3 className="font-semibold text-amber-800 mb-2 font-sans flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              Tips for a great rant
            </h3>
            <ul className="text-sm text-amber-700 space-y-1 font-sans">
              <li>• Be honest and authentic — people connect with real emotions</li>
              <li>• Keep it readable — short paragraphs work best</li>
              <li>• Stay respectful — vent about situations, not individuals</li>
              <li>• Add context — help readers understand your perspective</li>
            </ul>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default RantPage;
