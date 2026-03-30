import { useState, useCallback } from 'react';
import { postsApi, commentsApi } from '../services/api';
import { shareUrls } from '../utils/helpers';

/**
 * Custom hook for post-related actions (like, bookmark, share, comments)
 */
export const usePostActions = (postId, isAuthenticated, login) => {
  const [liked, setLiked] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [linkCopied, setLinkCopied] = useState(false);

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
      console.error('Failed to toggle like:', err);
    }
  }, [postId, isAuthenticated, login]);

  const handleBookmark = useCallback(async () => {
    if (!isAuthenticated) {
      login();
      return;
    }
    try {
      const result = await postsApi.toggleBookmark(postId);
      setBookmarked(result.bookmarked);
    } catch (err) {
      console.error('Failed to toggle bookmark:', err);
    }
  }, [postId, isAuthenticated, login]);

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
 */
export const useCommentActions = (postId, isAuthenticated, login) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchComments = useCallback(async () => {
    try {
      const data = await commentsApi.getByPost(postId);
      setComments(data);
    } catch (err) {
      console.error('Failed to fetch comments:', err);
    }
  }, [postId]);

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
      console.error('Failed to post comment:', err);
    } finally {
      setSubmitting(false);
    }
  }, [postId, newComment, isAuthenticated, login]);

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
      console.error('Failed to like comment:', err);
    }
  }, [isAuthenticated, login]);

  const handleDeleteComment = useCallback(async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await commentsApi.delete(commentId);
      setComments(prev => prev.filter(c => c.comment_id !== commentId));
    } catch (err) {
      console.error('Failed to delete comment:', err);
    }
  }, []);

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
