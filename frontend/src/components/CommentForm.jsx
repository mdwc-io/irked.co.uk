import React from 'react';
import { Avatar, AvatarImage, AvatarFallback } from './ui/avatar';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Loader2 } from 'lucide-react';

/**
 * Comment submission form with user avatar
 */
const CommentForm = ({ 
  user, 
  isAuthenticated, 
  newComment, 
  setNewComment, 
  submitting, 
  onSubmit 
}) => {
  if (!isAuthenticated) return null;
  
  return (
    <form onSubmit={onSubmit} className="mb-8" data-testid="comment-form">
      <div className="flex gap-4">
        <Avatar className="w-10 h-10 shrink-0">
          <AvatarImage src={user?.picture} alt={user?.name} />
          <AvatarFallback className="bg-[#B8860B] text-white font-sans">
            {user?.name?.charAt(0) || 'U'}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <Textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Add a comment..."
            className="mb-2 font-serif resize-none"
            rows={3}
            data-testid="comment-textarea"
          />
          <Button 
            type="submit" 
            disabled={submitting || !newComment.trim()}
            className="bg-gray-600 hover:bg-gray-900 text-white font-sans"
            data-testid="comment-submit-btn"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Posting...
              </>
            ) : (
              'Post comment'
            )}
          </Button>
        </div>
      </div>
    </form>
  );
};

export default CommentForm;
