import React from 'react';
import { Button } from './ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { Heart, MessageCircle, Bookmark, Share2, Twitter, Linkedin, Link2, Check } from 'lucide-react';

/**
 * Post action buttons (like, comment count, bookmark, share)
 */
const PostActions = ({
  liked,
  likeCount,
  commentCount,
  bookmarked,
  linkCopied,
  onLike,
  onBookmark,
  onShareTwitter,
  onShareLinkedIn,
  onCopyLink
}) => {
  return (
    <div className="flex items-center justify-between py-4 border-t border-b">
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          onClick={onLike}
          className={`font-sans ${liked ? 'text-red-500' : 'text-gray-600'}`}
          data-testid="like-button"
        >
          <Heart className={`w-5 h-5 mr-2 ${liked ? 'fill-current' : ''}`} />
          {likeCount}
        </Button>
        <Button variant="ghost" className="font-sans text-gray-600">
          <MessageCircle className="w-5 h-5 mr-2" />
          {commentCount}
        </Button>
      </div>
      <div className="flex items-center gap-2">
        <Button 
          variant="ghost" 
          onClick={onBookmark}
          className={`font-sans ${bookmarked ? 'text-[#B8860B]' : 'text-gray-600'}`}
          data-testid="bookmark-button"
        >
          <Bookmark className={`w-5 h-5 ${bookmarked ? 'fill-current' : ''}`} />
        </Button>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="font-sans text-gray-600" data-testid="share-button">
              <Share2 className="w-5 h-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={onShareTwitter} className="cursor-pointer font-sans">
              <Twitter className="w-4 h-4 mr-2" />
              Share on Twitter
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onShareLinkedIn} className="cursor-pointer font-sans">
              <Linkedin className="w-4 h-4 mr-2" />
              Share on LinkedIn
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onCopyLink} className="cursor-pointer font-sans">
              {linkCopied ? (
                <>
                  <Check className="w-4 h-4 mr-2 text-green-600" />
                  <span className="text-green-600">Link copied!</span>
                </>
              ) : (
                <>
                  <Link2 className="w-4 h-4 mr-2" />
                  Copy link
                </>
              )}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};

export default PostActions;
