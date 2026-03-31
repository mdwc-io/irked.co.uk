import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ReadingProgress from '../components/ReadingProgress';
import RelatedPosts from '../components/RelatedPosts';
import QuickReactions from '../components/QuickReactions';
import CommentThread from '../components/CommentThread';
import AudioPlayer from '../components/AudioPlayer';
import { Card, CardContent, CardHeader } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '../components/ui/avatar';
import { Textarea } from '../components/ui/textarea';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { postsApi, commentsApi, audioApi } from '../services/api';
import { calculateReadingTime, shareUrls } from '../utils/helpers';
import { 
  Calendar, MessageCircle, Heart, Bookmark, Share2, 
  ArrowLeft, ThumbsUp, Reply, MoreHorizontal, Trash2,
  AlertCircle, Clock, Twitter, Linkedin, Link2, Check
} from 'lucide-react';

const PostPage = () => {
  const { postId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, login } = useAuth();
  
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

  useEffect(() => {
    const fetchPost = async () => {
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
        } catch (_audioErr) {
          // Audio not available for this post - expected behavior
        }
      } catch (err) {
        // Error: Failed to fetch post: - handled silently
        setError('Post not found');
      } finally {
        setLoading(false);
      }
    };

    fetchPost();
  }, [postId]);

  const handleLike = async () => {
    if (!isAuthenticated) {
      login();
      return;
    }
    try {
      const result = await postsApi.toggleLike(postId);
      setLiked(result.liked);
      setLikeCount(result.like_count);
    } catch (err) {
      // Error: Failed to toggle like: - handled silently
    }
  };

  const handleBookmark = async () => {
    if (!isAuthenticated) {
      login();
      return;
    }
    try {
      const result = await postsApi.toggleBookmark(postId);
      setBookmarked(result.bookmarked);
    } catch (err) {
      // Error: Failed to toggle bookmark: - handled silently
    }
  };

  const handleShare = async () => { // eslint-disable-line no-unused-vars
    if (navigator.share) {
      await navigator.share({
        title: post.title,
        text: post.excerpt,
        url: window.location.href,
      });
    } else {
      handleCopyLink();
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleShareTwitter = () => {
    const url = shareUrls.twitter(window.location.href, `${post.title} - Check out this post on Irked!`);
    window.open(url, '_blank', 'width=550,height=420');
  };

  const handleShareLinkedIn = () => {
    const url = shareUrls.linkedin(window.location.href, post.title);
    window.open(url, '_blank', 'width=550,height=420');
  };

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    
    if (!isAuthenticated) {
      login();
      return;
    }

    try {
      setSubmitting(true);
      const comment = await commentsApi.create(postId, newComment);
      setComments([...comments, comment]);
      setNewComment('');
    } catch (err) {
      // Error: Failed to post comment: - handled silently
    } finally {
      setSubmitting(false);
    }
  };

  const handleLikeComment = async (commentId) => { // eslint-disable-line no-unused-vars
    if (!isAuthenticated) {
      login();
      return;
    }
    try {
      const result = await commentsApi.toggleLike(commentId);
      setComments(comments.map(c => 
        c.comment_id === commentId 
          ? { ...c, like_count: result.like_count, liked: result.liked }
          : c
      ));
    } catch (err) {
      // Error: Failed to like comment: - handled silently
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await commentsApi.delete(commentId);
      setComments(comments.filter(c => c.comment_id !== commentId));
    } catch (err) {
      // Error: Failed to delete comment: - handled silently
    }
  };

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
            <div className="flex items-center gap-2 mb-4">
              <Badge className={`${getCategoryColor(post.category)} font-sans`}>
                {post.category}
              </Badge>
              {post.moderation?.status === 'completed' && (
                <Badge className="bg-emerald-100 text-emerald-800 font-sans text-xs">
                  AI moderated
                </Badge>
              )}
            </div>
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
            <div className="flex items-center justify-between border-t border-b border-gray-200 py-4 mb-6">
              <div className="flex items-center gap-4">
                <Button 
                  variant="ghost" 
                  onClick={handleLike}
                  className={`font-sans ${liked ? 'text-red-500' : 'text-gray-600'}`}
                >
                  <Heart className={`w-5 h-5 mr-2 ${liked ? 'fill-current' : ''}`} />
                  {likeCount}
                </Button>
                <Button variant="ghost" className="font-sans text-gray-600">
                  <MessageCircle className="w-5 h-5 mr-2" />
                  {comments.length}
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  variant="ghost" 
                  onClick={handleBookmark}
                  className={`font-sans ${bookmarked ? 'text-[#B8860B]' : 'text-gray-600'}`}
                  data-testid="bookmark-button"
                >
                  <Bookmark className={`w-5 h-5 ${bookmarked ? 'fill-current' : ''}`} />
                </Button>
                
                {/* Share Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="font-sans text-gray-600" data-testid="share-button">
                      <Share2 className="w-5 h-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem onClick={handleShareTwitter} className="cursor-pointer font-sans">
                      <Twitter className="w-4 h-4 mr-2" />
                      Share on Twitter
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleShareLinkedIn} className="cursor-pointer font-sans">
                      <Linkedin className="w-4 h-4 mr-2" />
                      Share on LinkedIn
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleCopyLink} className="cursor-pointer font-sans">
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

            {/* Quick Reactions */}
            <div className="mb-8">
              <p className="text-sm text-gray-500 mb-3 font-sans">How did this make you feel?</p>
              <QuickReactions postId={postId} />
            </div>
          </article>

          {/* Comments Section */}
          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-6 font-sans">
              Comments ({comments.length})
            </h2>

            {/* Comment Form */}
            <Card className="border-2 mb-8">
              <CardContent className="pt-6">
                {isAuthenticated ? (
                  <form onSubmit={handleSubmitComment}>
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
                          className="mb-3 font-serif resize-none"
                          rows={3}
                        />
                        <div className="flex justify-end">
                          <Button 
                            type="submit" 
                            disabled={!newComment.trim() || submitting}
                            className="bg-gray-600 hover:bg-gray-900 text-white font-sans"
                          >
                            {submitting ? 'Posting...' : 'Post comment'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </form>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-gray-600 mb-4 font-serif">Sign in to join the conversation</p>
                    <Button onClick={login} className="bg-gray-600 hover:bg-gray-900 text-white font-sans">
                      Sign in to comment
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Comments List - Threaded */}
            <CommentThread 
              comments={comments}
              postId={postId}
              onCommentAdded={(newComment) => setComments([...comments, newComment])}
              onCommentDeleted={handleDeleteComment}
              formatDate={formatDate}
            />
          </section>

          {/* Related Posts */}
          <RelatedPosts postId={postId} currentCategory={post.category} />
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default PostPage;
