import { useState, useCallback } from 'react';
import { postsApi, commentsApi } from '../services/api';
import { shareUrls } from '../utils/helpers';

/**
 * Custom hook for post-related actions (like, bookmark, share, comments)
 * @param {string} postId - The post ID
 * @param {boolean} isAuthenticated - Whether the user is authenticated
 * @param {Function} login - Login function to trigger auth modal
 * @param {Function} showError - Optional toast function to display errors
 */
export const usePostActions = (postId, isAuthenticated, login, showError = null) => {
  const [liked, setLiked] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [linkCopied, setLinkCopied] = useState(false);

  const handleError = useCallback((message) => {
    if (showError) {
      showError({ title: message, variant: 'destructive' });
    }
  }, [showError]);

  const handleLike = useCallback(async () => {
    if (!isAuthenticated) {
      login();
      return;
    }
    try {
      const result = await postsApi.toggleLike(postId);
      setLiked(result.liked);
      setLikeCount(result.like_count);
    } catch (err) {
      handleError('Unable to like post. Please try again.');
    }
  }, [postId, isAuthenticated, login, handleError]);

  const handleBookmark = useCallback(async () => {
    if (!isAuthenticated) {
      login();
      return;
    }
    try {
      const result = await postsApi.toggleBookmark(postId);
      setBookmarked(result.bookmarked);
    } catch (err) {
      handleError('Unable to save post. Please try again.');
    }
  }, [postId, isAuthenticated, login, handleError]);

  const handleCopyLink = useCallback(() => {
    navigator.clipboard.writeText(window.location.href);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  }, []);

  const handleShare = useCallback(async (post) => {
    if (navigator.share) {
      await navigator.share({
        title: post.title,
        text: post.excerpt,
        url: window.location.href,
      });
    } else {
      handleCopyLink();
    }
  }, [handleCopyLink]);

  const handleShareTwitter = useCallback((post) => {
    const url = shareUrls.twitter(window.location.href, `${post.title} - Check out this post on Irked!`);
    window.open(url, '_blank', 'width=550,height=420');
  }, []);

  const handleShareLinkedIn = useCallback((post) => {
    const url = shareUrls.linkedin(window.location.href, post.title);
    window.open(url, '_blank', 'width=550,height=420');
  }, []);

  const setInitialLikeCount = useCallback((count) => {
    setLikeCount(count);
  }, []);

  return {
    liked,
    bookmarked,
    likeCount,
    linkCopied,
    handleLike,
    handleBookmark,
    handleShare,
    handleCopyLink,
    handleShareTwitter,
    handleShareLinkedIn,
    setInitialLikeCount
  };
};

/**
 * Custom hook for comment actions
 * @param {string} postId - The post ID
 * @param {boolean} isAuthenticated - Whether the user is authenticated
 * @param {Function} login - Login function to trigger auth modal
 * @param {Function} showError - Optional toast function to display errors
 */
export const useCommentActions = (postId, isAuthenticated, login, showError = null) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleError = useCallback((message) => {
    if (showError) {
      showError({ title: message, variant: 'destructive' });
    }
  }, [showError]);

  const fetchComments = useCallback(async () => {
    try {
      const data = await commentsApi.getByPost(postId);
      setComments(data);
    } catch (err) {
      handleError('Unable to load comments. Please refresh the page.');
    }
  }, [postId, handleError]);

  const handleSubmitComment = useCallback(async (e) => {
    e?.preventDefault();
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
    } catch (err) {
      handleError('Unable to post comment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }, [postId, newComment, isAuthenticated, login, handleError]);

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
    } catch (err) {
      handleError('Unable to like comment. Please try again.');
    }
  }, [isAuthenticated, login, handleError]);

  const handleDeleteComment = useCallback(async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await commentsApi.delete(commentId);
      setComments(prev => prev.filter(c => c.comment_id !== commentId));
    } catch (err) {
      handleError('Unable to delete comment. Please try again.');
    }
  }, [handleError]);

  return {
    comments,
    setComments,
    newComment,
    setNewComment,
    submitting,
    fetchComments,
    handleSubmitComment,
    handleLikeComment,
    handleDeleteComment
  };
};

export default usePostActions;
