import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { analyticsApi } from '../services/api';
import { 
  BarChart3, Eye, Heart, MessageCircle, Share2, TrendingUp,
  Users, FileText, Mail, Clock, Loader2, ArrowUp, ArrowDown
} from 'lucide-react';

// Simple line chart using CSS
const MiniChart = ({ data, height: _height = 60 }) => {
  if (!data || data.length === 0) {
    return <div className="h-16 flex items-center justify-center text-gray-400 text-sm">No data</div>;
  }
  
  const maxValue = Math.max(...data.map(d => d.views || d.count || 0), 1);
  
  return (
    <div className="flex items-end gap-1 h-16">
      {data.slice(-14).map((item) => {
        const value = item.views || item.count || 0;
        const heightPercent = (value / maxValue) * 100;
        return (
          <div
            key={item.date || `${item.views}-${item.count}`}
            className="flex-1 bg-[#B8860B]/20 hover:bg-[#B8860B]/40 rounded-t transition-colors"
            style={{ height: `${Math.max(heightPercent, 5)}%` }}
            title={`${item.date}: ${value} views`}
          />
        );
      })}
    </div>
  );
};

const StatCard = ({ icon: _Icon, title, value, change, subtitle, color = "text-gray-600" }) => (
  <Card className="border-2">
    <CardContent className="pt-4">
      <div className="flex items-center justify-between">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color.replace('text-', 'bg-')}/10`}>
          <_Icon className={`w-5 h-5 ${color}`} />
        </div>
        {change !== undefined && (
          <Badge className={`${change >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'} font-sans`}>
            {change >= 0 ? <ArrowUp className="w-3 h-3 mr-1" /> : <ArrowDown className="w-3 h-3 mr-1" />}
            {Math.abs(change)}%
          </Badge>
        )}
      </div>
      <p className="mt-3 text-2xl font-bold text-gray-900 font-sans">{value.toLocaleString()}</p>
      <p className="text-sm text-gray-500 font-sans">{title}</p>
      {subtitle && <p className="text-xs text-gray-400 font-sans mt-1">{subtitle}</p>}
    </CardContent>
  </Card>
);

const AnalyticsDashboard = ({ isAdmin = false }) => {
  const { user: _user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        if (isAdmin) {
          const data = await analyticsApi.getAdminAnalytics();
          setAnalytics(data);
        } else {
          const data = await analyticsApi.getMyAnalytics();
          setAnalytics(data);
        }
      } catch (err) {
        // Error: Failed to fetch analytics: - handled silently
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [isAdmin]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-[#B8860B] animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12 text-red-500">
        <p>Failed to load analytics: {error}</p>
      </div>
    );
  }

  if (!analytics) return null;

  // Admin dashboard
  if (isAdmin && analytics.overview) {
    return (
      <div className="space-y-6" data-testid="admin-analytics">
        {/* Overview Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard 
            icon={FileText} 
            title="Total posts" 
            value={analytics.overview.total_posts} 
            color="text-blue-600"
          />
          <StatCard 
            icon={Users} 
            title="Total users" 
            value={analytics.overview.total_users}
            subtitle={`${analytics.overview.new_users_30d} new this month`}
            color="text-green-600"
          />
          <StatCard 
            icon={Eye} 
            title="Views (30d)" 
            value={analytics.overview.views_30d}
            subtitle={`${analytics.overview.views_7d} this week`}
            color="text-purple-600"
          />
          <StatCard 
            icon={Mail} 
            title="Subscribers" 
            value={analytics.overview.total_subscribers}
            color="text-[#B8860B]"
          />
        </div>

        {/* Pending Actions */}
        {(analytics.pending.posts_to_review > 0 || analytics.pending.author_applications > 0) && (
          <Card className="border-2 border-amber-200 bg-amber-50">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-sans flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-600" />
                Pending actions
              </CardTitle>
            </CardHeader>
            <CardContent className="flex gap-4">
              {analytics.pending.posts_to_review > 0 && (
                <Badge className="bg-amber-100 text-amber-800 font-sans">
                  {analytics.pending.posts_to_review} posts to review
                </Badge>
              )}
              {analytics.pending.author_applications > 0 && (
                <Badge className="bg-amber-100 text-amber-800 font-sans">
                  {analytics.pending.author_applications} author applications
                </Badge>
              )}
            </CardContent>
          </Card>
        )}

        {/* Views Chart */}
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="text-lg font-sans flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#B8860B]" />
              Views over time
            </CardTitle>
          </CardHeader>
          <CardContent>
            <MiniChart data={analytics.views_by_day} />
            <p className="text-xs text-gray-400 mt-2 text-center font-sans">Last 14 days</p>
          </CardContent>
        </Card>

        {/* Top Posts */}
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="text-lg font-sans flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#B8860B]" />
              Top performing posts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics.top_posts.map((post, i) => (
                <div key={post.post_id} className="flex items-center gap-3">
                  <span className="text-lg font-bold text-gray-300 w-6 font-sans">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate font-sans">{post.title}</p>
                    <p className="text-xs text-gray-500 font-sans">by {post.author_name}</p>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-500">
                    <span className="flex items-center gap-1 font-sans">
                      <Eye className="w-4 h-4" />{post.views}
                    </span>
                    <span className="flex items-center gap-1 font-sans">
                      <Heart className="w-4 h-4" />{post.likes}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Author dashboard
  return (
    <div className="space-y-6" data-testid="author-analytics">
      {/* Overview Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard 
          icon={FileText} 
          title="Your posts" 
          value={analytics.total_posts} 
          color="text-blue-600"
        />
        <StatCard 
          icon={Eye} 
          title="Total views" 
          value={analytics.total_views}
          color="text-purple-600"
        />
        <StatCard 
          icon={Heart} 
          title="Total likes" 
          value={analytics.total_likes}
          color="text-red-500"
        />
        <StatCard 
          icon={MessageCircle} 
          title="Comments" 
          value={analytics.total_comments}
          color="text-green-600"
        />
      </div>

      {/* Engagement Rate */}
      <Card className="border-2">
        <CardContent className="pt-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 font-sans">Engagement rate</p>
              <p className="text-3xl font-bold text-gray-900 font-sans">{analytics.engagement_rate}%</p>
            </div>
            <div className="text-right text-sm text-gray-500 font-sans">
              <p>{analytics.total_shares} shares</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Views Chart */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="text-lg font-sans flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#B8860B]" />
            Your views over time
          </CardTitle>
        </CardHeader>
        <CardContent>
          <MiniChart data={analytics.views_by_day} />
          <p className="text-xs text-gray-400 mt-2 text-center font-sans">Last 14 days</p>
        </CardContent>
      </Card>

      {/* Top Posts */}
      {analytics.top_posts && analytics.top_posts.length > 0 && (
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="text-lg font-sans flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#B8860B]" />
              Your best performing posts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics.top_posts.map((post, i) => (
                <div key={post.post_id} className="flex items-center gap-3">
                  <span className="text-lg font-bold text-gray-300 w-6 font-sans">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate font-sans">{post.title}</p>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-500">
                    <span className="flex items-center gap-1 font-sans">
                      <Eye className="w-4 h-4" />{post.views}
                    </span>
                    <span className="flex items-center gap-1 font-sans">
                      <Heart className="w-4 h-4" />{post.likes}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AnalyticsDashboard;
