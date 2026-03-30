import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { discoverApi } from '../services/api';
import { calculateReadingTime } from '../utils/helpers';
import { Flame, Clock, Heart, ArrowRight, Loader2 } from 'lucide-react';

const RantOfTheWeek = () => {
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchRant = async () => {
      try {
        const data = await discoverApi.getRantOfTheWeek();
        setPost(data);
      } catch (err) {
        // Error: Failed to fetch rant of the week: - handled silently
      } finally {
        setLoading(false);
      }
    };
    fetchRant();
  }, []);

  if (loading) {
    return (
      <Card className="border-2 border-[#B8860B] p-6 bg-gradient-to-br from-[#B8860B]/5 to-transparent">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 text-[#B8860B] animate-spin" />
        </div>
      </Card>
    );
  }

  if (!post) return null;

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
    <Card 
      className="border-2 border-[#B8860B] p-6 bg-gradient-to-br from-[#B8860B]/5 to-transparent relative overflow-hidden"
      data-testid="rant-of-the-week"
    >
      {/* Decorative flame */}
      <div className="absolute -top-4 -right-4 w-24 h-24 bg-[#B8860B]/10 rounded-full blur-2xl"></div>
      
      <div className="relative">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 bg-[#B8860B] rounded-full flex items-center justify-center">
            <Flame className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#B8860B] font-sans uppercase tracking-wide">Rant of the week</h3>
            <p className="text-xs text-gray-500 font-sans">Most engaging post</p>
          </div>
        </div>
        
        <Badge className={`${getCategoryColor(post.category)} mb-3 font-sans`}>
          {post.category}
        </Badge>
        
        <h4 className="text-xl font-bold text-gray-900 font-sans mb-2">
          {post.title}
        </h4>
        
        <p className="text-gray-600 font-serif mb-4 line-clamp-3">
          {post.excerpt}
        </p>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span className="flex items-center gap-1 font-sans">
              <Clock className="w-4 h-4" />
              {calculateReadingTime(post.content || post.excerpt)}
            </span>
            <span className="flex items-center gap-1 font-sans">
              <Heart className="w-4 h-4" />
              {post.like_count || 0}
            </span>
          </div>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/post/${post.post_id}`)}
            className="text-[#B8860B] hover:bg-[#B8860B]/10 font-sans"
            data-testid="rant-of-week-read"
          >
            Read now
            <ArrowRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </div>
    </Card>
  );
};

export default RantOfTheWeek;
