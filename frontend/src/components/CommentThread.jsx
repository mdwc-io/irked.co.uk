import React, { useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Avatar, AvatarImage, AvatarFallback } from './ui/avatar';
import { Textarea } from './ui/textarea';
import { commentsApi } from '../services/api';
import { ThumbsUp, Reply, Trash2, ChevronDown, ChevronUp, CornerDownRight } from 'lucide-react';

const CommentThread = ({ 
  comments, 
  postId, 
  onCommentAdded, 
  onCommentDeleted,
  formatDate 
}) => {
  const { user, isAuthenticated, login } = useAuth();
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyContent, setReplyContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [expandedReplies, setExpandedReplies] = useState({});

  // Build a flat structure with depth info
  const flatComments = useMemo(() => {
    const commentMap = new Map();
    const result = [];
    
    // Create map
    comments.forEach(c => {
      commentMap.set(c.comment_id, { ...c, children: [] });
    });
    
    // Build children arrays
    comments.forEach(c => {
      if (c.parent_comment_id && commentMap.has(c.parent_comment_id)) {
        commentMap.get(c.parent_comment_id).children.push(c.comment_id);
      }
    });
    
    // DFS to flatten with depth
    const visited = new Set();
    const dfs = (commentId, depth) => {
      if (visited.has(commentId)) return;
      visited.add(commentId);
      
      const comment = commentMap.get(commentId);
      if (!comment) return;
      
      result.push({ ...comment, depth });
      
      // Only show children if expanded (or if depth 0)
      if (depth === 0 || expandedReplies[commentId]) {
        comment.children.forEach(childId => dfs(childId, depth + 1));
      }
    };
    
    // Start with root comments (no parent)
    comments
      .filter(c => !c.parent_comment_id)
      .forEach(c => dfs(c.comment_id, 0));
    
    return result;
  }, [comments, expandedReplies]);

  const handleReply = async (parentCommentId) => {
    if (!replyContent.trim()) return;

    setSubmitting(true);
    try {
      const newComment = await commentsApi.create(postId, {
        content: replyContent,
        parent_comment_id: parentCommentId
      });
      onCommentAdded(newComment);
      setReplyContent('');
      setReplyingTo(null);
      setExpandedReplies(prev => ({ ...prev, [parentCommentId]: true }));
    } catch (err) {
      // Error: Failed to post reply: - handled silently
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (commentId) => {
    if (!isAuthenticated) {
      login();
      return;
    }
    try {
      await commentsApi.like(commentId);
    } catch (err) {
      // Error: Failed to like: - handled silently
    }
  };

  const toggleReplies = (commentId) => {
    setExpandedReplies(prev => ({ ...prev, [commentId]: !prev[commentId] }));
  };

  if (comments.length === 0) {
    return (
      <p className="text-center text-gray-500 py-8 font-serif">
        No comments yet. Be the first to share your thoughts!
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {flatComments.map((comment) => {
        const hasChildren = comment.children && comment.children.length > 0;
        const isExpanded = expandedReplies[comment.comment_id];
        const maxDepth = 3;
        
        return (
          <div 
            key={comment.comment_id}
            style={{ marginLeft: `${Math.min(comment.depth, maxDepth) * 32}px` }}
            className={comment.depth > 0 ? 'border-l-2 border-gray-100 pl-4' : ''}
          >
            <Card className="border-2">
              <CardContent className="pt-4 pb-3">
                <div className="flex gap-3">
                  <Avatar className="w-8 h-8 border border-gray-200 flex-shrink-0">
                    <AvatarImage src={comment.user_picture} alt={comment.user_name} />
                    <AvatarFallback className="font-sans text-sm">
                      {comment.user_name?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900 font-sans text-sm">
                          {comment.user_name}
                        </span>
                        <span className="text-xs text-gray-500 font-sans">
                          {formatDate(comment.created_at)}
                        </span>
                      </div>
                      {user?.user_id === comment.user_id && (
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => onCommentDeleted(comment.comment_id)}
                          className="text-gray-400 hover:text-red-500 h-6 w-6 p-0"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                    <p className="text-gray-700 text-sm mb-2 font-serif">{comment.content}</p>
                    
                    <div className="flex items-center gap-3">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleLike(comment.comment_id)}
                        className="font-sans text-gray-500 h-7 px-2"
                      >
                        <ThumbsUp className="w-3 h-3 mr-1" />
                        <span className="text-xs">{comment.like_count || 0}</span>
                      </Button>
                      
                      {comment.depth < maxDepth && isAuthenticated && (
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => setReplyingTo(
                            replyingTo === comment.comment_id ? null : comment.comment_id
                          )}
                          className="font-sans text-gray-500 h-7 px-2"
                        >
                          <Reply className="w-3 h-3 mr-1" />
                          <span className="text-xs">Reply</span>
                        </Button>
                      )}
                      
                      {hasChildren && (
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => toggleReplies(comment.comment_id)}
                          className="font-sans text-[#B8860B] h-7 px-2"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-3 h-3 mr-1" />
                          ) : (
                            <ChevronDown className="w-3 h-3 mr-1" />
                          )}
                          <span className="text-xs">
                            {isExpanded ? 'Hide' : 'Show'} {comment.children.length} {comment.children.length === 1 ? 'reply' : 'replies'}
                          </span>
                        </Button>
                      )}
                    </div>

                    {/* Reply Form */}
                    {replyingTo === comment.comment_id && (
                      <div className="mt-3 flex gap-2">
                        <CornerDownRight className="w-4 h-4 text-gray-300 flex-shrink-0 mt-2" />
                        <div className="flex-1">
                          <Textarea
                            placeholder={`Reply to ${comment.user_name}...`}
                            value={replyContent}
                            onChange={(e) => setReplyContent(e.target.value)}
                            className="mb-2 font-serif resize-none text-sm"
                            rows={2}
                          />
                          <div className="flex gap-2 justify-end">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => { setReplyingTo(null); setReplyContent(''); }}
                              className="font-sans text-sm"
                            >
                              Cancel
                            </Button>
                            <Button 
                              size="sm"
                              disabled={!replyContent.trim() || submitting}
                              onClick={() => handleReply(comment.comment_id)}
                              className="bg-gray-600 hover:bg-gray-900 text-white font-sans text-sm"
                            >
                              {submitting ? 'Posting...' : 'Reply'}
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        );
      })}
    </div>
  );
};

export default CommentThread;
