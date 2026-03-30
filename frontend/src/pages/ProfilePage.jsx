import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { Label } from '../components/ui/label';
import { postsApi, paymentsApi } from '../services/api';
// Note: usersApi is available but not used in this component
import { 
  User, Mail, Crown, Calendar, FileText, Heart, Bookmark, 
  Settings, CreditCard, Check, ArrowRight, Shield
} from 'lucide-react';

const ProfilePage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [savedPosts, setSavedPosts] = useState([]);
  const [paymentHistory, setPaymentHistory] = useState([]);
  
  // Map URL params to tab names
  const getInitialTab = () => {
    const param = searchParams.get('tab');
    if (param === 'saved') return 'saved_posts';
    return param || 'profile';
  };
  
  const [activeTab, setActiveTab] = useState(getInitialTab());
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate]);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      setLoadingData(true);
      try {
        const [bookmarks, payments] = await Promise.all([
          postsApi.getBookmarks().catch(() => []),
          paymentsApi.getHistory().catch(() => [])
        ]);
        setSavedPosts(bookmarks);
        setPaymentHistory(payments);
      } catch (err) {
        // Error: Failed to fetch data: - handled silently
      } finally {
        setLoadingData(false);
      }
    };
    fetchData();
  }, [user]);

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-16 h-16 border-4 border-[#B8860B] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const getMembershipColor = (tier) => {
    switch (tier) {
      case 'premium': return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'supporter': return 'bg-amber-100 text-amber-800 border-amber-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const membershipTiers = [
    {
      id: 'free',
      name: 'Free',
      price: '£0',
      period: 'forever',
      features: ['Read all posts', 'Comment on posts', 'Like and bookmark'],
      current: user.membership_tier === 'free' || !user.membership_tier
    },
    {
      id: 'supporter',
      name: 'Supporter',
      price: '£3',
      period: 'month',
      features: ['All Free features', 'Ad-free experience', 'Early access to posts', 'Supporter badge'],
      current: user.membership_tier === 'supporter',
      recommended: true
    },
    {
      id: 'premium',
      name: 'Premium',
      price: '£7',
      period: 'month',
      features: ['All Supporter features', 'Exclusive content', 'Direct author access', 'Premium badge'],
      current: user.membership_tier === 'premium'
    }
  ];

  // Admin users automatically have premium access
  const isAdmin = user.role === 'admin';

  const handleUpgrade = async (tier) => {
    try {
      const result = await paymentsApi.createSubscription(tier);
      if (result.checkout_url) {
        window.location.href = result.checkout_url;
      }
    } catch (err) {
      // Error: Failed to create subscription: - handled silently
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'saved', label: 'Saved posts', icon: Bookmark },
    { id: 'membership', label: 'Membership', icon: Crown },
    { id: 'payments', label: 'Payment history', icon: CreditCard },
    // Show Admin panel link for admin users
    ...(user?.role === 'admin' ? [{ id: 'admin', label: 'Admin panel', icon: Shield }] : [])
  ];

  // Handle admin panel tab click - redirect to admin page
  const handleTabClick = (tabId) => {
    if (tabId === 'admin') {
      navigate('/admin');
    } else {
      setActiveTab(tabId);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="pt-24 pb-16 px-6">
        <div className="max-w-4xl mx-auto">
          {/* Profile Header */}
          <div className="flex items-center gap-6 mb-8">
            <Avatar className="w-24 h-24 border-4 border-gray-200">
              <AvatarImage src={user.picture} alt={user.name} />
              <AvatarFallback className="text-3xl font-bold font-sans">
                {user.name?.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 font-sans">{user.name}</h1>
              <p className="text-gray-600 font-sans flex items-center gap-2">
                <Mail className="w-4 h-4" />
                {user.email}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <Badge className={`${getMembershipColor(user.membership_tier)} font-sans capitalize`}>
                  {user.membership_tier || 'Free'} member
                </Badge>
                {user.role === 'admin' && (
                  <Badge className="bg-red-100 text-red-800 border-red-300 font-sans">Admin</Badge>
                )}
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-8 border-b border-gray-200 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabClick(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 font-sans text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-[#B8860B] text-[#B8860B]'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          {activeTab === 'profile' && (
            <Card className="border-2">
              <CardHeader>
                <CardTitle className="font-sans">Profile information</CardTitle>
                <CardDescription className="font-serif">
                  {user.auth_provider === 'google' 
                    ? 'Your account details from Google sign-in'
                    : 'Your account details'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="font-sans">Full name</Label>
                  <Input value={user.name} disabled className="mt-1 font-sans" />
                </div>
                <div>
                  <Label className="font-sans">Email address</Label>
                  <Input value={user.email} disabled className="mt-1 font-sans" />
                </div>
                <div>
                  <Label className="font-sans">Sign-in method</Label>
                  <Input 
                    value={user.auth_provider === 'google' ? 'Google account' : 'Email and password'} 
                    disabled 
                    className="mt-1 font-sans" 
                  />
                </div>
                <div>
                  <Label className="font-sans">Member since</Label>
                  <Input 
                    value={user.created_at ? formatDate(user.created_at) : 'Unknown'} 
                    disabled 
                    className="mt-1 font-sans" 
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'saved' && (
            <div>
              {loadingData ? (
                <div className="text-center py-12">
                  <div className="w-8 h-8 border-4 border-[#B8860B] border-t-transparent rounded-full animate-spin mx-auto"></div>
                </div>
              ) : savedPosts.length === 0 ? (
                <Card className="border-2">
                  <CardContent className="py-12 text-center">
                    <Bookmark className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600 font-serif">No saved posts yet</p>
                    <Button 
                      onClick={() => navigate('/')}
                      className="mt-4 bg-gray-600 hover:bg-gray-900 text-white font-sans"
                    >
                      Browse posts
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4">
                  {savedPosts.map((post) => (
                    <Card 
                      key={post.post_id} 
                      className="border-2 hover:border-[#B8860B] cursor-pointer transition-colors"
                      onClick={() => navigate(`/post/${post.post_id}`)}
                    >
                      <CardContent className="py-4">
                        <h3 className="font-bold text-gray-900 font-sans">{post.title}</h3>
                        <p className="text-gray-600 text-sm font-serif">{post.excerpt}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'membership' && (
            <div>
              {/* Admin notice */}
              {isAdmin && (
                <Card className="border-2 border-green-200 bg-green-50 mb-6">
                  <CardContent className="py-4">
                    <div className="flex items-center gap-3">
                      <Crown className="w-6 h-6 text-green-600" />
                      <div>
                        <p className="font-bold text-green-800 font-sans">Admin privileges active</p>
                        <p className="text-sm text-green-700 font-sans">As an admin, you have full access to all premium features without requiring a subscription.</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
              
              <div className="grid md:grid-cols-3 gap-6">
                {membershipTiers.map((tier) => (
                  <Card 
                    key={tier.id} 
                    className={`border-2 relative ${
                      tier.recommended && !isAdmin ? 'border-[#B8860B]' : ''
                    } ${tier.current || (isAdmin && tier.id === 'premium') ? 'bg-gray-50' : ''}`}
                  >
                    {tier.recommended && !isAdmin && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <Badge className="bg-[#B8860B] text-white font-sans">Recommended</Badge>
                      </div>
                    )}
                    <CardHeader className="text-center">
                      <CardTitle className="font-sans">{tier.name}</CardTitle>
                      <div className="mt-2">
                        <span className="text-3xl font-bold text-gray-900">{tier.price}</span>
                        <span className="text-gray-600 font-sans">/{tier.period}</span>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-3 mb-6">
                        {tier.features.map((feature) => (
                          <li key={feature} className="flex items-center gap-2 text-sm font-sans">
                            <Check className="w-4 h-4 text-green-500" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                      {isAdmin && tier.id === 'premium' ? (
                        <Button disabled className="w-full font-sans bg-green-600">
                          Admin access
                        </Button>
                      ) : tier.current ? (
                        <Button disabled className="w-full font-sans">
                          Current plan
                        </Button>
                      ) : tier.id === 'free' ? (
                        <Button variant="outline" disabled className="w-full font-sans">
                          Basic plan
                        </Button>
                      ) : isAdmin ? (
                        <Button variant="outline" disabled className="w-full font-sans">
                          Not required
                        </Button>
                      ) : (
                        <Button 
                          onClick={() => handleUpgrade(tier.id)}
                          className="w-full bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
                        >
                          Upgrade
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'payments' && (
            <div>
              {loadingData ? (
                <div className="text-center py-12">
                  <div className="w-8 h-8 border-4 border-[#B8860B] border-t-transparent rounded-full animate-spin mx-auto"></div>
                </div>
              ) : paymentHistory.length === 0 ? (
                <Card className="border-2">
                  <CardContent className="py-12 text-center">
                    <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600 font-serif">No payment history</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {paymentHistory.map((payment) => (
                    <Card key={payment.payment_id} className="border-2">
                      <CardContent className="py-4 flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-900 font-sans">{payment.description}</p>
                          <p className="text-sm text-gray-500 font-sans">{formatDate(payment.created_at)}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-gray-900 font-sans">£{payment.amount}</p>
                          <Badge className={`font-sans ${
                            payment.status === 'completed' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {payment.status}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default ProfilePage;
