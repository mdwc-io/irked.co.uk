import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ReadingProgress from '../components/ReadingProgress';
import RelatedPosts from '../components/RelatedPosts';
import QuickReactions from '../components/QuickReactions';
import AudioPlayer from '../components/AudioPlayer';
import PostActions from '../components/PostActions';
import CommentSection from '../components/CommentSection';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '../components/ui/avatar';
import { useToast } from '../hooks/use-toast';
import { postsApi, commentsApi, audioApi } from '../services/api';
import { calculateReadingTime, shareUrls } from '../utils/helpers';
import { Calendar, ArrowLeft, AlertCircle, Clock } from 'lucide-react';

const PostPage = () => {
  const { postId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, login } = useAuth();
  const { toast } = useToast();
  
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [liked, setLiked] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [linkCopied, setLinkCopied] = useState(false);
  const [audioInfo, setAudioInfo] = useState(null);

  const fetchPostData = useCallback(async () => {
    try {
      setLoading(true);
      const postData = await postsApi.getById(postId);
      setPost(postData);
      setLikeCount(postData.like_count || 0);
      
      const commentsData = await commentsApi.getByPost(postId);
      setComments(commentsData);
      
      // Fetch audio info
      try {
        const audioData = await audioApi.getInfo(postId);
        setAudioInfo(audioData);
      } catch {
        // Audio not available for this post - that's fine
      }
    } catch (err) {
      // Error handled silently
      setError('Post not found');
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    fetchPostData();
  }, [fetchPostData]);

  const handleLike = useCallback(async () => {
    if (!isAuthenticated) {
      login();
      return;
    }
    try {
      const result = await postsApi.toggleLike(postId);
      setLiked(result.liked);
      setLikeCount(result.like_count);
    } catch {
      toast({ title: 'Unable to like post', variant: 'destructive' });
    }
  }, [postId, isAuthenticated, login, toast]);

  const handleBookmark = useCallback(async () => {
    if (!isAuthenticated) {
      login();
      return;
    }
    try {
      const result = await postsApi.toggleBookmark(postId);
      setBookmarked(result.bookmarked);
    } catch {
      toast({ title: 'Unable to save post', variant: 'destructive' });
    }
  }, [postId, isAuthenticated, login, toast]);

  const handleCopyLink = useCallback(() => {
    navigator.clipboard.writeText(window.location.href);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  }, []);

  const handleShare = useCallback(async () => {
    if (navigator.share && post) {
      await navigator.share({
        title: post.title,
        text: post.excerpt,
        url: window.location.href,
      });
    } else {
      handleCopyLink();
    }
  }, [post, handleCopyLink]);

  const handleShareTwitter = useCallback(() => {
    if (!post) return;
    const url = shareUrls.twitter(window.location.href, `${post.title} - Check out this post on Irked!`);
    window.open(url, '_blank', 'width=550,height=420');
  }, [post]);

  const handleShareLinkedIn = useCallback(() => {
    if (!post) return;
    const url = shareUrls.linkedin(window.location.href, post.title);
    window.open(url, '_blank', 'width=550,height=420');
  }, [post]);

  const handleSubmitComment = useCallback(async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    
    if (!isAuthenticated) {
      login();
      return;
    }

    try {
      setSubmitting(true);
      const comment = await commentsApi.create(postId, newComment);
      setComments(prev => [...prev, comment]);
      setNewComment('');
    } catch {
      toast({ title: 'Unable to post comment', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  }, [postId, newComment, isAuthenticated, login, toast]);

  const handleLikeComment = useCallback(async (commentId) => {
    if (!isAuthenticated) {
      login();
      return;
    }
    try {
      const result = await commentsApi.toggleLike(commentId);
      setComments(prev => prev.map(c => 
        c.comment_id === commentId 
          ? { ...c, like_count: result.like_count, liked: result.liked }
          : c
      ));
    } catch {
      toast({ title: 'Unable to like comment', variant: 'destructive' });
    }
  }, [isAuthenticated, login, toast]);

  const handleDeleteComment = useCallback(async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await commentsApi.delete(commentId);
      setComments(prev => prev.filter(c => c.comment_id !== commentId));
    } catch {
      toast({ title: 'Unable to delete comment', variant: 'destructive' });
    }
  }, [toast]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', { 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric' 
    });
  };

  const getCategoryColor = (category) => {
    const colors = {
      'Rants & vents': 'bg-red-100 text-red-800 border-red-200',
      'Life observations': 'bg-blue-100 text-blue-800 border-blue-200',
      'Unpopular opinions': 'bg-purple-100 text-purple-800 border-purple-200',
      'Personal stories': 'bg-green-100 text-green-800 border-green-200'
    };
    return colors[category] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="pt-24 pb-16 px-6">
          <div className="max-w-3xl mx-auto">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
              <div className="h-12 bg-gray-200 rounded w-3/4 mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
              <div className="space-y-4">
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded w-5/6"></div>
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="pt-24 pb-16 px-6">
          <div className="max-w-3xl mx-auto text-center">
            <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2 font-sans">Post not found</h1>
            <p className="text-gray-600 mb-6 font-serif">The post you're looking for doesn't exist or has been removed.</p>
            <Button 
              onClick={() => navigate('/')}
              className="bg-gray-600 hover:bg-gray-900 text-white font-sans"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to home
            </Button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <ReadingProgress />
      <Header />
      <div className="pt-24 pb-16 px-6">
        <div className="max-w-3xl mx-auto">
          {/* Back Button */}
          <Button 
            variant="ghost" 
            onClick={() => navigate(-1)}
            className="mb-6 text-gray-600 hover:text-gray-900 font-sans"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>

          {/* Post Header */}
          <article>
            <Badge className={`${getCategoryColor(post.category)} mb-4 font-sans`}>
              {post.category}
            </Badge>
            <h1 className="text-4xl font-bold text-gray-900 mb-4 font-serif">{post.title}</h1>
            
            <div className="flex items-center gap-4 mb-8">
              <Avatar className="w-12 h-12 border-2 border-gray-200">
                <AvatarImage src={post.author_picture} alt={post.author_name} />
                <AvatarFallback className="font-sans">{post.author_name?.charAt(0)}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium text-gray-900 font-sans">{post.author_name}</p>
                <p className="text-sm text-gray-500 font-sans flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {formatDate(post.created_at)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {calculateReadingTime(post.content)}
                  </span>
                </p>
              </div>
            </div>

            {/* Post Content */}
            <div className="prose prose-lg max-w-none mb-8 font-serif">
              <p className="text-gray-600 text-lg leading-relaxed whitespace-pre-wrap">
                {post.content}
              </p>
            </div>

            {/* Audio Player */}
            {audioInfo?.available && (
              <div className="mb-8">
                <AudioPlayer postId={postId} audioInfo={audioInfo} />
              </div>
            )}

            {/* Tags */}
            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-8">
                {post.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="font-sans">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}

            {/* Action Buttons */}
            <PostActions
              liked={liked}
              likeCount={likeCount}
              commentCount={comments.length}
              bookmarked={bookmarked}
              linkCopied={linkCopied}
              onLike={handleLike}
              onBookmark={handleBookmark}
              onShareTwitter={handleShareTwitter}
              onShareLinkedIn={handleShareLinkedIn}
              onCopyLink={handleCopyLink}
            />

            {/* Quick Reactions */}
            <div className="mb-8 mt-6">
              <p className="text-sm text-gray-500 mb-3 font-sans">How did this make you feel?</p>
              <QuickReactions postId={postId} />
            </div>
          </article>

          {/* Comments Section */}
          <CommentSection
            comments={comments}
            user={user}
            isAuthenticated={isAuthenticated}
            newComment={newComment}
            setNewComment={setNewComment}
            submitting={submitting}
            onSubmitComment={handleSubmitComment}
            onLikeComment={handleLikeComment}
            onDeleteComment={handleDeleteComment}
            onLogin={login}
          />

          {/* Related Posts */}
          <RelatedPosts postId={postId} currentCategory={post.category} />
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default PostPage;
