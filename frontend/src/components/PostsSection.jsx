import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { postsApi } from '../services/api';
import { calculateReadingTime } from '../utils/helpers';
import { Calendar, MessageCircle, Heart, ChevronRight, AlertCircle, Clock, X } from 'lucide-react';

const PostsSection = ({ hideSectionWrapper = false }) => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeCategory, setActiveCategory] = useState(null);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Check URL for category filter
  useEffect(() => {
    const categoryParam = searchParams.get('category');
    if (categoryParam) {
      setActiveCategory(categoryParam);
    }
  }, [searchParams]);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        setLoading(true);
        const data = await postsApi.getAll(activeCategory, 0, 6);
        if (data.length === 0 && !activeCategory) {
          // Fallback demo posts only if no filter active
          setPosts([
            {
              post_id: '1',
              title: "The absurdity of small talk",
              excerpt: "Why do we pretend to care about the weather when we meet someone?",
              category: "Life observations",
              created_at: "2025-01-15T10:00:00Z",
              comment_count: 42,
              like_count: 128
            },
            {
              post_id: '2',
              title: "Parking etiquette doesn't exist",
              excerpt: "A deep dive into why people can't park between two lines.",
              category: "Rants & vents",
              created_at: "2025-01-12T10:00:00Z",
              comment_count: 67,
              like_count: 234
            },
            {
              post_id: '3',
              title: "Remote work is overrated",
              excerpt: "Yes, I said it. Here's why the office isn't all bad.",
              category: "Unpopular opinions",
              created_at: "2025-01-10T10:00:00Z",
              comment_count: 89,
              like_count: 156
            }
          ]);
          setError('Demo posts - no posts in database yet');
        } else {
          setPosts(data);
          setError(null);
        }
      } catch (err) {
        // Error: Failed to fetch posts: - handled silently
        setError('Unable to load posts. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, [activeCategory]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', { 
      day: 'numeric', 
      month: 'short', 
      year: 'numeric' 
    });
  };

  const getCategoryColor = (category) => {
    const colors = {
      'Rants & vents': 'bg-red-100 text-red-800 border-red-200 hover:bg-red-200',
      'Life observations': 'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200',
      'Unpopular opinions': 'bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-200',
      'Personal stories': 'bg-green-100 text-green-800 border-green-200 hover:bg-green-200'
    };
    return colors[category] || 'bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200';
  };

  const handleCategoryClick = (e, category) => {
    e.stopPropagation();
    if (activeCategory === category) {
      setActiveCategory(null);
      setSearchParams({});
    } else {
      setActiveCategory(category);
      setSearchParams({ category });
    }
  };

  const clearFilter = () => {
    setActiveCategory(null);
    setSearchParams({});
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((item) => (
            <Card key={`skeleton-${item}`} className="border-2 animate-pulse">
              <CardHeader>
                <div className="h-6 bg-gray-200 rounded w-1/3 mb-3"></div>
                <div className="h-8 bg-gray-200 rounded w-full mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-2/3"></div>
              </CardHeader>
              <CardContent>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      );
    }

    return (
      <>
        {/* Category Filter Indicator */}
        {activeCategory && (
          <div className="flex items-center gap-2 mb-6" data-testid="category-filter-active">
            <span className="text-sm text-gray-600 font-sans">Filtering by:</span>
            <Badge className={`${getCategoryColor(activeCategory)} font-sans cursor-pointer`}>
              {activeCategory}
              <button onClick={clearFilter} className="ml-2 hover:text-gray-900">
                <X className="w-3 h-3" />
              </button>
            </Badge>
          </div>
        )}

        {error && !activeCategory && (
          <div className="flex items-center justify-center gap-2 text-amber-600 mb-6">
            <AlertCircle className="w-5 h-5" />
            <span className="font-sans text-sm">Showing sample posts - {error}</span>
          </div>
        )}

        {posts.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600 font-serif mb-4">No posts found in this category.</p>
            <Button variant="outline" onClick={clearFilter} className="font-sans">
              Clear filter
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => (
              <Card 
                key={post.post_id} 
                className="border-2 hover:border-[#B8860B] transition-all duration-300 cursor-pointer group hover:shadow-lg"
                onClick={() => navigate(`/post/${post.post_id}`)}
                data-testid={`post-card-${post.post_id}`}
              >
                <CardHeader>
                  <div className="flex items-center gap-2 mb-2">
                    <Badge 
                      className={`${getCategoryColor(post.category)} w-fit font-sans cursor-pointer transition-colors`}
                      onClick={(e) => handleCategoryClick(e, post.category)}
                      data-testid={`category-badge-${post.category}`}
                    >
                      {post.category}
                    </Badge>
                    {post.moderation?.status === 'completed' && (
                      <Badge className="bg-emerald-100 text-emerald-800 font-sans text-xs">
                        AI moderated
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="text-xl font-bold text-gray-900 group-hover:text-[#B8860B] transition-colors font-sans">
                    {post.title}
                  </CardTitle>
                  <CardDescription className="text-gray-600 font-serif">
                    {post.excerpt}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <div className="flex items-center gap-4">
                      <span className="flex items-center gap-1 font-sans">
                        <Calendar className="w-4 h-4" />
                        {formatDate(post.created_at)}
                      </span>
                      <span className="flex items-center gap-1 font-sans text-gray-400">
                        <Clock className="w-4 h-4" />
                        {calculateReadingTime(post.content || post.excerpt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1 font-sans">
                        <Heart className="w-4 h-4" />
                        {post.like_count || 0}
                      </span>
                      <span className="flex items-center gap-1 font-sans">
                        <MessageCircle className="w-4 h-4" />
                        {post.comment_count || 0}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <div className="text-center mt-12">
          <Button 
            variant="outline" 
            size="lg"
            className="border-2 border-gray-300 hover:border-[#B8860B] hover:bg-[#B8860B] hover:text-white font-sans transition-all duration-300"
            onClick={() => navigate('/posts')}
          >
            View all posts
            <ChevronRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
      </>
    );
  };

  // If used inside HomePage with custom wrapper
  if (hideSectionWrapper) {
    return renderContent();
  }

  // Standalone section with full wrapper
  return (
    <section id="posts" className="py-20 px-6 bg-gray-50">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-4xl font-bold text-center text-gray-900 mb-4 font-serif">Latest posts</h2>
        <p className="text-center text-gray-600 mb-12 font-serif">Fresh rants, observations, and thoughts from the community.</p>
        {renderContent()}
      </div>
    </section>
  );
};

export default PostsSection;
