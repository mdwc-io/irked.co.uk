import React from 'react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Avatar, AvatarImage, AvatarFallback } from './ui/avatar';
import { Heart, MoreHorizontal, Loader2, Trash2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

/**
 * Comment form for authenticated users
 */
export const CommentFormSection = ({ 
  user, 
  isAuthenticated, 
  newComment, 
  setNewComment, 
  submitting, 
  onSubmit,
  onLogin 
}) => {
  if (!isAuthenticated) {
    return (
      <Card className="border-2 mb-8">
        <CardContent className="py-8 text-center">
          <p className="text-gray-600 font-sans mb-4">Sign in to join the conversation</p>
          <Button onClick={onLogin} className="bg-gray-600 hover:bg-gray-900 text-white font-sans">
            Sign in to comment
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2 mb-8">
      <CardContent className="pt-6">
        <form onSubmit={onSubmit}>
          <div className="flex gap-4">
            <Avatar className="w-10 h-10 border border-gray-200">
              <AvatarImage src={user?.picture} alt={user?.name} />
              <AvatarFallback className="font-sans">{user?.name?.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <Textarea
                placeholder="Share your thoughts..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="mb-3 font-serif"
                rows={3}
                data-testid="comment-input"
              />
              <Button 
                type="submit" 
                disabled={!newComment.trim() || submitting}
                className="bg-gray-600 hover:bg-gray-900 text-white font-sans"
                data-testid="submit-comment"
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
      </CardContent>
    </Card>
  );
};

/**
 * Single comment display
 */
export const CommentItem = ({ 
  comment, 
  user, 
  onLike, 
  onDelete 
}) => {
  const canDelete = user?.user_id === comment.user_id || user?.role === 'admin';
  
  return (
    <Card className="border hover:border-gray-300 transition-colors" data-testid={`comment-${comment.comment_id}`}>
      <CardContent className="pt-4">
        <div className="flex gap-4">
          <Avatar className="w-10 h-10 border border-gray-200">
            <AvatarImage src={comment.user_picture} alt={comment.user_name} />
            <AvatarFallback className="font-sans">{comment.user_name?.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <div>
                <span className="font-medium text-gray-900 font-sans">{comment.user_name}</span>
                <span className="text-gray-500 text-sm ml-2 font-sans">
                  {new Date(comment.created_at).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short'
                  })}
                </span>
              </div>
              {canDelete && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem 
                      onClick={() => onDelete(comment.comment_id)}
                      className="text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
            <p className="text-gray-700 font-serif leading-relaxed">{comment.content}</p>
            <div className="flex items-center gap-4 mt-3">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => onLike(comment.comment_id)}
                className={`font-sans ${comment.liked ? 'text-red-500' : 'text-gray-500'}`}
              >
                <Heart className={`w-4 h-4 mr-1 ${comment.liked ? 'fill-current' : ''}`} />
                {comment.like_count || 0}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

/**
 * Comments list section
 */
const CommentSection = ({ 
  comments, 
  user, 
  isAuthenticated,
  newComment,
  setNewComment,
  submitting,
  onSubmitComment,
  onLikeComment,
  onDeleteComment,
  onLogin
}) => {
  return (
    <section data-testid="comments-section">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 font-sans">
        Comments ({comments.length})
      </h2>

      <CommentFormSection
        user={user}
        isAuthenticated={isAuthenticated}
        newComment={newComment}
        setNewComment={setNewComment}
        submitting={submitting}
        onSubmit={onSubmitComment}
        onLogin={onLogin}
      />

      {comments.length === 0 ? (
        <p className="text-gray-500 text-center py-8 font-sans">
          No comments yet. Be the first to share your thoughts!
        </p>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => (
            <CommentItem
              key={comment.comment_id}
              comment={comment}
              user={user}
              onLike={onLikeComment}
              onDelete={onDeleteComment}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default CommentSection;
