import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { BookMarked, FileText, Heart, Settings, Crown } from 'lucide-react';

const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading, checkAuth: _checkAuth, isAuthenticated } = useAuth();
  const [dashboardUser, setDashboardUser] = useState(location.state?.user || null);

  useEffect(() => {
    // If user passed from AuthCallback, use that
    if (location.state?.user) {
      setDashboardUser(location.state.user);
      return;
    }

    // Otherwise check auth
    if (!loading && !isAuthenticated) {
      navigate('/', { replace: true });
    } else if (user) {
      setDashboardUser(user);
    }
  }, [loading, isAuthenticated, user, navigate, location.state]);

  if (loading && !dashboardUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#B8860B] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-sans">Loading...</p>
        </div>
      </div>
    );
  }

  if (!dashboardUser) {
    return null;
  }

  const getMembershipColor = (tier) => {
    switch (tier) {
      case 'premium': return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'supporter': return 'bg-amber-100 text-amber-800 border-amber-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="pt-24 pb-16 px-6">
        <div className="max-w-6xl mx-auto">
          {/* Welcome Section */}
          <div className="mb-8">
            <div className="flex items-center gap-4 mb-4">
              <Avatar className="w-16 h-16 border-2 border-gray-200">
                <AvatarImage src={dashboardUser.picture} alt={dashboardUser.name} />
                <AvatarFallback className="text-xl font-bold font-sans">
                  {dashboardUser.name?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 font-sans">
                  Welcome back, {dashboardUser.name?.split(' ')[0] || 'there'}!
                </h1>
                <div className="flex items-center gap-2 mt-1">
                  <Badge className={`${getMembershipColor(dashboardUser.membership_tier)} font-sans capitalize`}>
                    {dashboardUser.membership_tier || 'Free'} member
                  </Badge>
                  {dashboardUser.role === 'admin' && (
                    <Badge className="bg-red-100 text-red-800 border-red-300 font-sans">
                      Admin
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card className="border-2 hover:border-[#B8860B] transition-colors cursor-pointer">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 font-sans">My posts</CardTitle>
                <FileText className="w-5 h-5 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-900">0</div>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-[#B8860B] transition-colors cursor-pointer">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 font-sans">Saved posts</CardTitle>
                <BookMarked className="w-5 h-5 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-900">0</div>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-[#B8860B] transition-colors cursor-pointer">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 font-sans">Likes received</CardTitle>
                <Heart className="w-5 h-5 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-900">0</div>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-[#B8860B] transition-colors cursor-pointer">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 font-sans">Membership</CardTitle>
                <Crown className="w-5 h-5 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold text-gray-900 capitalize">
                  {dashboardUser.membership_tier || 'Free'}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content Area */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Recent Activity */}
            <div className="lg:col-span-2">
              <Card className="border-2">
                <CardHeader>
                  <CardTitle className="text-xl font-bold text-gray-900 font-sans">Recent activity</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12 text-gray-500 font-serif">
                    <p>No activity yet. Start by exploring posts!</p>
                    <Button 
                      className="mt-4 bg-gray-600 hover:bg-gray-900 text-white font-sans"
                      onClick={() => navigate('/')}
                    >
                      Browse posts
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Quick Actions */}
              <Card className="border-2">
                <CardHeader>
                  <CardTitle className="text-xl font-bold text-gray-900 font-sans">Quick actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button 
                    variant="outline" 
                    className="w-full justify-start border-2 font-sans hover:bg-[#B8860B] hover:text-white hover:border-[#B8860B]"
                    onClick={() => navigate('/rant')}
                    data-testid="quick-action-write-post"
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    Write a rant
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start border-2 font-sans hover:bg-[#B8860B] hover:text-white hover:border-[#B8860B]"
                    onClick={() => navigate('/profile?tab=saved')}
                    data-testid="quick-action-saved-posts"
                  >
                    <BookMarked className="w-4 h-4 mr-2" />
                    View saved posts
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start border-2 font-sans hover:bg-[#B8860B] hover:text-white hover:border-[#B8860B]"
                    onClick={() => navigate('/profile')}
                    data-testid="quick-action-settings"
                  >
                    <Settings className="w-4 h-4 mr-2" />
                    Account settings
                  </Button>
                </CardContent>
              </Card>

              {/* Upgrade Card (for free users) */}
              {dashboardUser.membership_tier === 'free' && (
                <Card className="border-2 border-[#B8860B] bg-gradient-to-br from-amber-50 to-white">
                  <CardHeader>
                    <CardTitle className="text-xl font-bold text-gray-900 font-sans flex items-center gap-2">
                      <Crown className="w-5 h-5 text-[#B8860B]" />
                      Upgrade your membership
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 font-serif mb-4">
                      Unlock unlimited posts, premium content, and more!
                    </p>
                    <Button className="w-full bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans">
                      View plans
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Dashboard;
