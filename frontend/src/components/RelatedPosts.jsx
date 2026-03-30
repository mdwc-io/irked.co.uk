import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { discoverApi } from '../services/api';
import { calculateReadingTime } from '../utils/helpers';
import { Sparkles, Clock, ArrowRight } from 'lucide-react';

const RelatedPosts = ({ postId, currentCategory: _currentCategory }) => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchRelated = async () => {
      if (!postId) return;
      try {
        const data = await discoverApi.getRelated(postId, 3);
        setPosts(data);
      } catch (err) {
        // Error: Failed to fetch related posts: - handled silently
      } finally {
        setLoading(false);
      }
    };
    fetchRelated();
  }, [postId]);

  if (loading || posts.length === 0) return null;

  const getCategoryColor = (category) => {
    const colors = {
      'Rants & vents': 'bg-red-100 text-red-800',
      'Life observations': 'bg-blue-100 text-blue-800',
      'Unpopular opinions': 'bg-purple-100 text-purple-800',
      'Personal stories': 'bg-green-100 text-green-800'
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="mt-12 pt-8 border-t border-gray-200" data-testid="related-posts">
      <div className="flex items-center gap-2 mb-6">
        <Sparkles className="w-5 h-5 text-[#B8860B]" />
        <h3 className="text-xl font-bold text-gray-900 font-sans">You might also like</h3>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {posts.map((post) => (
          <Card
            key={post.post_id}
            className="border-2 hover:border-[#B8860B] transition-all duration-300 cursor-pointer group p-4"
            onClick={() => navigate(`/post/${post.post_id}`)}
            data-testid={`related-post-${post.post_id}`}
          >
            <Badge className={`${getCategoryColor(post.category)} text-xs mb-2 font-sans`}>
              {post.category}
            </Badge>
            <h4 className="font-semibold text-gray-900 group-hover:text-[#B8860B] transition-colors font-sans line-clamp-2 mb-2">
              {post.title}
            </h4>
            <p className="text-sm text-gray-600 font-serif line-clamp-2 mb-3">
              {post.excerpt}
            </p>
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span className="flex items-center gap-1 font-sans">
                <Clock className="w-3 h-3" />
                {calculateReadingTime(post.content || post.excerpt)}
              </span>
              <span className="flex items-center gap-1 font-sans text-[#B8860B] opacity-0 group-hover:opacity-100 transition-opacity">
                Read <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default RelatedPosts;
