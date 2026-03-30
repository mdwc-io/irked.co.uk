import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { discoverApi } from '../services/api';
import { calculateReadingTime } from '../utils/helpers';
import { TrendingUp, Clock, Heart, Loader2 } from 'lucide-react';

const TrendingPosts = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTrending = async () => {
      try {
        const data = await discoverApi.getTrending(5);
        setPosts(data);
      } catch (err) {
        // Error: Failed to fetch trending posts: - handled silently
      } finally {
        setLoading(false);
      }
    };
    fetchTrending();
  }, []);

  if (loading) {
    return (
      <Card className="border-2 p-6">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 text-gray-400 animate-spin" />
        </div>
      </Card>
    );
  }

  if (posts.length === 0) return null;

  return (
    <Card className="border-2 p-6" data-testid="trending-posts">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="w-5 h-5 text-[#B8860B]" />
        <h3 className="text-lg font-bold text-gray-900 font-sans">Trending this week</h3>
      </div>
      
      <div className="space-y-4">
        {posts.map((post, index) => (
          <button
            key={post.post_id}
            onClick={() => navigate(`/post/${post.post_id}`)}
            className="w-full text-left group"
            data-testid={`trending-post-${index}`}
          >
            <div className="flex gap-3">
              <span className="text-2xl font-bold text-gray-200 group-hover:text-[#B8860B] transition-colors font-sans">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-gray-900 group-hover:text-[#B8860B] transition-colors font-sans line-clamp-2">
                  {post.title}
                </h4>
                <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                  <span className="flex items-center gap-1 font-sans">
                    <Clock className="w-3 h-3" />
                    {calculateReadingTime(post.content || post.excerpt)}
                  </span>
                  <span className="flex items-center gap-1 font-sans">
                    <Heart className="w-3 h-3" />
                    {post.like_count || 0}
                  </span>
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </Card>
  );
};

export default TrendingPosts;
