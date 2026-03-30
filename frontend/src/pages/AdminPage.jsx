import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import AnalyticsDashboard from '../components/AnalyticsDashboard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { 
  postsApi, adminApi, settingsApi, authorApi, pollsApi, 
  moderationApi, socialApi, analyticsApi, scheduledApi, stripeSettingsApi 
} from '../services/api';
import { staticData } from '../services/api';
import { 
  Plus, FileText, Users, BarChart3, MessageCircle, 
  Eye, EyeOff, Trash2, Edit, AlertCircle, ShieldCheck, Settings, Save,
  UserPlus, ClipboardCheck, Share2, CheckCircle, XCircle, Loader2, Calendar, Clock, CreditCard,
  Ban, Key, UserX, Shield
} from 'lucide-react';

const AdminPage = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading, isAuthenticated, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('posts');
  const [posts, setPosts] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // New post form state
  const [newPost, setNewPost] = useState({
    title: '',
    excerpt: '',
    content: '',
    category: '',
    tags: '',
    scheduledAt: null
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Site settings state
  const [siteSettings, setSiteSettings] = useState({
    site_name: 'Irked',
    tagline: '',
    description: '',
    author: {
      name: '',
      role: '',
      image: '',
      bio: '',
      expertise: []
    },
    social_links: {
      twitter: '',
      email: '',
      github: ''
    },
    stats: {
      coffees: 0,
      rants: 0
    }
  });
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsError, setSettingsError] = useState('');
  const [settingsSuccess, setSettingsSuccess] = useState('');
  const [expertiseInput, setExpertiseInput] = useState('');

  // Moderation queue state
  const [moderationQueue, setModerationQueue] = useState([]);
  const [moderationLoading, setModerationLoading] = useState(false);
  
  // Author applications state
  const [authorApplications, setAuthorApplications] = useState([]);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  
  // Social platforms state
  const [socialPlatforms, setSocialPlatforms] = useState([]);
  const [socialLoading, setSocialLoading] = useState(false);
  const [socialCredentials, setSocialCredentials] = useState({});
  const [savingSocial, setSavingSocial] = useState(false);
  const [socialSuccess, setSocialSuccess] = useState('');
  
  // Scheduled posts state
  const [scheduledPosts, setScheduledPosts] = useState([]);
  
  // Stripe settings state
  const [stripeSettings, setStripeSettings] = useState({ stripe_api_key: '', is_configured: false, is_live: false });
  const [stripeKey, setStripeKey] = useState('');
  const [stripeLoading, setStripeLoading] = useState(false);
  const [stripeSaving, setStripeSaving] = useState(false);
  const [stripeSuccess, setStripeSuccess] = useState('');
  const [stripeError, setStripeError] = useState('');

  // Members management state
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [resetPasswordUserId, setResetPasswordUserId] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [memberActionLoading, setMemberActionLoading] = useState(null);

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !isAdmin)) {
      navigate('/', { replace: true });
    }
  }, [authLoading, isAuthenticated, isAdmin, navigate]);

  useEffect(() => {
    const fetchData = async () => {
      if (!isAdmin) return;
      setLoading(true);
      try {
        const [postsData, statsData, settingsData] = await Promise.all([
          postsApi.getAll(null, 0, 100).catch(() => []),
          adminApi.getStats().catch(() => null),
          settingsApi.get().catch(() => null)
        ]);
        setPosts(postsData);
        setStats(statsData);
        if (settingsData) {
          setSiteSettings(settingsData);
          setExpertiseInput(settingsData.author?.expertise?.join(', ') || '');
        }
      } catch (err) {
        console.error('Failed to fetch admin data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isAdmin]);

  // Fetch moderation queue when tab changes
  useEffect(() => {
    if (activeTab === 'moderation' && isAdmin) {
      const fetchQueue = async () => {
        setModerationLoading(true);
        try {
          const data = await moderationApi.getQueue();
          setModerationQueue(data);
        } catch (err) {
          console.error('Failed to fetch moderation queue:', err);
        } finally {
          setModerationLoading(false);
        }
      };
      fetchQueue();
    }
  }, [activeTab, isAdmin]);

  // Fetch author applications when tab changes
  useEffect(() => {
    if (activeTab === 'authors' && isAdmin) {
      const fetchApplications = async () => {
        setApplicationsLoading(true);
        try {
          const data = await authorApi.getApplications('pending');
          setAuthorApplications(data);
        } catch (err) {
          console.error('Failed to fetch applications:', err);
        } finally {
          setApplicationsLoading(false);
        }
      };
      fetchApplications();
    }
  }, [activeTab, isAdmin]);

  // Fetch social platforms when tab changes
  useEffect(() => {
    if (activeTab === 'social' && isAdmin) {
      const fetchPlatforms = async () => {
        setSocialLoading(true);
        try {
          const [platformsData, credsData] = await Promise.all([
            socialApi.getPlatforms(),
            socialApi.getCredentials()
          ]);
          setSocialPlatforms(platformsData.platforms || []);
          setSocialCredentials(credsData || {});
        } catch (err) {
          console.error('Failed to fetch platforms:', err);
        } finally {
          setSocialLoading(false);
        }
      };
      fetchPlatforms();
    }
  }, [activeTab, isAdmin]);

  // Fetch scheduled posts
  useEffect(() => {
    if (activeTab === 'create' && isAdmin) {
      const fetchScheduled = async () => {
        try {
          const data = await scheduledApi.getScheduled();
          setScheduledPosts(data || []);
        } catch (err) {
          console.error('Failed to fetch scheduled posts:', err);
        }
      };
      fetchScheduled();
    }
  }, [activeTab, isAdmin]);

  // Fetch Stripe settings
  useEffect(() => {
    if (activeTab === 'payments' && isAdmin) {
      const fetchStripeSettings = async () => {
        setStripeLoading(true);
        try {
          const data = await stripeSettingsApi.get();
          setStripeSettings(data);
          setStripeKey(data.stripe_api_key || '');
        } catch (err) {
          console.error('Failed to fetch Stripe settings:', err);
        } finally {
          setStripeLoading(false);
        }
      };
      fetchStripeSettings();
    }
  }, [activeTab, isAdmin]);

  // Fetch members when tab changes
  useEffect(() => {
    if (activeTab === 'members' && isAdmin) {
      const fetchMembers = async () => {
        setMembersLoading(true);
        try {
          const data = await adminApi.getUsers();
          setMembers(data);
        } catch (err) {
          console.error('Failed to fetch members:', err);
        } finally {
          setMembersLoading(false);
        }
      };
      fetchMembers();
    }
  }, [activeTab, isAdmin]);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!newPost.title || !newPost.content || !newPost.category) {
      setError('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      const postData = {
        title: newPost.title,
        excerpt: newPost.excerpt || newPost.content.substring(0, 150) + '...',
        content: newPost.content,
        category: newPost.category,
        tags: newPost.tags.split(',').map(t => t.trim()).filter(t => t),
        is_published: !newPost.scheduledAt,
        scheduled_at: newPost.scheduledAt ? new Date(newPost.scheduledAt).toISOString() : null
      };
      
      const created = await postsApi.create(postData);
      setPosts([created, ...posts]);
      setNewPost({ title: '', excerpt: '', content: '', category: '', tags: '', scheduledAt: null });
      
      if (newPost.scheduledAt) {
        setSuccess(`Post scheduled for ${new Date(newPost.scheduledAt).toLocaleString('en-GB')}!`);
        // Refresh scheduled posts
        const scheduled = await scheduledApi.getScheduled();
        setScheduledPosts(scheduled || []);
      } else {
        setSuccess('Post created successfully!');
      }
    } catch (err) {
      setError(err.message || 'Failed to create post');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    try {
      await postsApi.delete(postId);
      setPosts(posts.filter(p => p.post_id !== postId));
    } catch (err) {
      console.error('Failed to delete post:', err);
    }
  };

  if (authLoading || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#B8860B] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-sans">Loading...</p>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'posts', label: 'Manage posts', icon: FileText },
    { id: 'create', label: 'Create post', icon: Plus },
    { id: 'members', label: 'Members', icon: Users },
    { id: 'moderation', label: 'Moderation', icon: ClipboardCheck },
    { id: 'authors', label: 'Authors', icon: UserPlus },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'social', label: 'Social media', icon: Share2 },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'settings', label: 'Site settings', icon: Settings }
  ];

  const handleReviewPost = async (postId, action) => {
    try {
      await moderationApi.reviewPost(postId, action);
      setModerationQueue(prev => prev.filter(p => p.post_id !== postId));
      setSuccess(`Post ${action}ed successfully!`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReviewApplication = async (appId, action) => {
    try {
      await authorApi.reviewApplication(appId, action);
      setAuthorApplications(prev => prev.filter(a => a.application_id !== appId));
      setSuccess(`Application ${action}ed successfully!`);
    } catch (err) {
      setError(err.message);
    }
  };

  // Member management handlers
  const handleSuspendUser = async (userId) => {
    if (!window.confirm('Are you sure you want to suspend/unsuspend this user?')) return;
    setMemberActionLoading(userId);
    try {
      const result = await adminApi.suspendUser(userId);
      setMembers(prev => prev.map(m => 
        m.user_id === userId ? { ...m, is_suspended: result.is_suspended } : m
      ));
      setSuccess(result.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setMemberActionLoading(null);
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`Are you sure you want to permanently delete ${userName}? This cannot be undone.`)) return;
    setMemberActionLoading(userId);
    try {
      await adminApi.deleteUser(userId);
      setMembers(prev => prev.filter(m => m.user_id !== userId));
      setSuccess('User deleted successfully');
    } catch (err) {
      setError(err.message);
    } finally {
      setMemberActionLoading(null);
    }
  };

  const handleResetPassword = async (userId) => {
    if (!newPassword || newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    setMemberActionLoading(userId);
    try {
      await adminApi.resetUserPassword(userId, newPassword);
      setSuccess('Password reset successfully');
      setResetPasswordUserId(null);
      setNewPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setMemberActionLoading(null);
    }
  };

  const handleUpdateUserRole = async (userId, newRole) => {
    setMemberActionLoading(userId);
    try {
      await adminApi.updateUserRole(userId, newRole);
      setMembers(prev => prev.map(m => 
        m.user_id === userId ? { ...m, role: newRole } : m
      ));
      setSuccess(`User role updated to ${newRole}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setMemberActionLoading(null);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSettingsError('');
    setSettingsSuccess('');
    setSettingsLoading(true);

    try {
      const updatedSettings = {
        ...siteSettings,
        author: {
          ...siteSettings.author,
          expertise: expertiseInput.split(',').map(e => e.trim()).filter(e => e)
        }
      };
      
      await settingsApi.update(updatedSettings);
      setSiteSettings(updatedSettings);
      setSettingsSuccess('Settings saved successfully!');
    } catch (err) {
      setSettingsError(err.message || 'Failed to save settings');
    } finally {
      setSettingsLoading(false);
    }
  };

  const updateAuthorField = (field, value) => {
    setSiteSettings(prev => ({
      ...prev,
      author: {
        ...prev.author,
        [field]: value
      }
    }));
  };

  const updateSocialLink = (field, value) => {
    setSiteSettings(prev => ({
      ...prev,
      social_links: {
        ...prev.social_links,
        [field]: value
      }
    }));
  };

  const updateStat = (field, value) => {
    setSiteSettings(prev => ({
      ...prev,
      stats: {
        ...prev.stats,
        [field]: parseInt(value) || 0
      }
    }));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="pt-24 pb-16 px-6">
        <div className="max-w-6xl mx-auto">
          {/* Admin Header */}
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 font-sans">Admin dashboard</h1>
              <p className="text-gray-600 font-sans">Manage posts, users, and site content</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-8 border-b border-gray-200 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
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

          {/* Stats Tab */}
          {activeTab === 'stats' && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card className="border-2">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600 font-sans">Total posts</CardTitle>
                  <FileText className="w-5 h-5 text-gray-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900">{stats?.total_posts || posts.length}</div>
                </CardContent>
              </Card>
              <Card className="border-2">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600 font-sans">Total users</CardTitle>
                  <Users className="w-5 h-5 text-gray-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900">{stats?.total_users || 0}</div>
                </CardContent>
              </Card>
              <Card className="border-2">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600 font-sans">Total comments</CardTitle>
                  <MessageCircle className="w-5 h-5 text-gray-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900">{stats?.total_comments || 0}</div>
                </CardContent>
              </Card>
              <Card className="border-2">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600 font-sans">Revenue</CardTitle>
                  <BarChart3 className="w-5 h-5 text-gray-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900">£{stats?.total_revenue || 0}</div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Site Settings Tab */}
          {activeTab === 'settings' && (
            <Card className="border-2">
              <CardHeader>
                <CardTitle className="font-sans">Site settings</CardTitle>
                <CardDescription className="font-serif">
                  Configure your site name, author information, and social links
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveSettings} className="space-y-8">
                  {settingsError && (
                    <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg">
                      <AlertCircle className="w-5 h-5" />
                      <span className="font-sans text-sm">{settingsError}</span>
                    </div>
                  )}
                  {settingsSuccess && (
                    <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg">
                      <AlertCircle className="w-5 h-5" />
                      <span className="font-sans text-sm">{settingsSuccess}</span>
                    </div>
                  )}

                  {/* Site Info */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold text-gray-900 font-sans border-b pb-2">Site information</h3>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <Label className="font-sans">Site name</Label>
                        <Input
                          value={siteSettings.site_name || ''}
                          onChange={(e) => setSiteSettings(prev => ({ ...prev, site_name: e.target.value }))}
                          placeholder="Irked"
                          className="mt-1 font-sans"
                        />
                      </div>
                      <div>
                        <Label className="font-sans">Tagline</Label>
                        <Input
                          value={siteSettings.tagline || ''}
                          onChange={(e) => setSiteSettings(prev => ({ ...prev, tagline: e.target.value }))}
                          placeholder="Sometimes you just need to vent"
                          className="mt-1 font-sans"
                        />
                      </div>
                    </div>
                    <div>
                      <Label className="font-sans">Description</Label>
                      <Textarea
                        value={siteSettings.description || ''}
                        onChange={(e) => setSiteSettings(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="A space for honest expression..."
                        className="mt-1 font-serif"
                        rows={2}
                      />
                    </div>
                  </div>

                  {/* Author Info */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold text-gray-900 font-sans border-b pb-2">Author information</h3>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <Label className="font-sans">Author name *</Label>
                        <Input
                          value={siteSettings.author?.name || ''}
                          onChange={(e) => updateAuthorField('name', e.target.value)}
                          placeholder="Your name"
                          className="mt-1 font-sans"
                        />
                      </div>
                      <div>
                        <Label className="font-sans">Role/Title</Label>
                        <Input
                          value={siteSettings.author?.role || ''}
                          onChange={(e) => updateAuthorField('role', e.target.value)}
                          placeholder="Founder & Chief Ranter"
                          className="mt-1 font-sans"
                        />
                      </div>
                    </div>
                    <div>
                      <Label className="font-sans">Profile image URL</Label>
                      <Input
                        value={siteSettings.author?.image || ''}
                        onChange={(e) => updateAuthorField('image', e.target.value)}
                        placeholder="https://example.com/your-photo.jpg"
                        className="mt-1 font-sans"
                      />
                      {siteSettings.author?.image && (
                        <div className="mt-2">
                          <img 
                            src={siteSettings.author.image} 
                            alt="Preview" 
                            className="w-20 h-20 rounded-full object-cover border-2 border-gray-200"
                            onError={(e) => e.target.style.display = 'none'}
                          />
                        </div>
                      )}
                    </div>
                    <div>
                      <Label className="font-sans">Bio</Label>
                      <Textarea
                        value={siteSettings.author?.bio || ''}
                        onChange={(e) => updateAuthorField('bio', e.target.value)}
                        placeholder="Tell readers about yourself..."
                        className="mt-1 font-serif"
                        rows={3}
                      />
                    </div>
                    <div>
                      <Label className="font-sans">Expertise (comma-separated)</Label>
                      <Input
                        value={expertiseInput}
                        onChange={(e) => setExpertiseInput(e.target.value)}
                        placeholder="Social commentary, Daily observations, Personal stories"
                        className="mt-1 font-sans"
                      />
                      <p className="text-xs text-gray-500 mt-1 font-sans">These appear as tags under your name</p>
                    </div>
                    <div>
                      <Label className="font-sans">Primary author email</Label>
                      <Input
                        value={siteSettings.primary_author_email || ''}
                        onChange={(e) => setSiteSettings(prev => ({ ...prev, primary_author_email: e.target.value }))}
                        placeholder="dan@irked.co.uk"
                        className="mt-1 font-sans"
                      />
                      <p className="text-xs text-gray-500 mt-1 font-sans">This author appears on the homepage featured section</p>
                    </div>
                  </div>

                  {/* Social Links */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold text-gray-900 font-sans border-b pb-2">Social links</h3>
                    <div className="grid md:grid-cols-3 gap-4">
                      <div>
                        <Label className="font-sans">Twitter/X</Label>
                        <Input
                          value={siteSettings.social_links?.twitter || ''}
                          onChange={(e) => updateSocialLink('twitter', e.target.value)}
                          placeholder="@username"
                          className="mt-1 font-sans"
                        />
                      </div>
                      <div>
                        <Label className="font-sans">Email</Label>
                        <Input
                          value={siteSettings.social_links?.email || ''}
                          onChange={(e) => updateSocialLink('email', e.target.value)}
                          placeholder="hello@irked.co.uk"
                          className="mt-1 font-sans"
                        />
                      </div>
                      <div>
                        <Label className="font-sans">Github</Label>
                        <Input
                          value={siteSettings.social_links?.github || ''}
                          onChange={(e) => updateSocialLink('github', e.target.value)}
                          placeholder="username"
                          className="mt-1 font-sans"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Fun Stats */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold text-gray-900 font-sans border-b pb-2">Fun statistics (manual)</h3>
                    <p className="text-sm text-gray-600 font-sans">Posts and comments are counted automatically. Set custom stats below:</p>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <Label className="font-sans">Coffees consumed</Label>
                        <Input
                          type="number"
                          value={siteSettings.stats?.coffees || 0}
                          onChange={(e) => updateStat('coffees', e.target.value)}
                          className="mt-1 font-sans"
                        />
                      </div>
                      <div>
                        <Label className="font-sans">Rants written</Label>
                        <Input
                          type="number"
                          value={siteSettings.stats?.rants || 0}
                          onChange={(e) => updateStat('rants', e.target.value)}
                          className="mt-1 font-sans"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      disabled={settingsLoading}
                      className="bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      {settingsLoading ? 'Saving...' : 'Save settings'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Create Post Tab */}
          {activeTab === 'create' && (
            <Card className="border-2">
              <CardHeader>
                <CardTitle className="font-sans">Create new post</CardTitle>
                <CardDescription className="font-serif">
                  Write and publish a new post to the blog
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreatePost} className="space-y-6">
                  {error && (
                    <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg">
                      <AlertCircle className="w-5 h-5" />
                      <span className="font-sans text-sm">{error}</span>
                    </div>
                  )}
                  {success && (
                    <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg">
                      <AlertCircle className="w-5 h-5" />
                      <span className="font-sans text-sm">{success}</span>
                    </div>
                  )}
                  
                  <div>
                    <Label className="font-sans">Title *</Label>
                    <Input
                      value={newPost.title}
                      onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
                      placeholder="Enter post title..."
                      className="mt-1 font-sans"
                    />
                  </div>

                  <div>
                    <Label className="font-sans">Category *</Label>
                    <Select
                      value={newPost.category}
                      onValueChange={(value) => setNewPost({ ...newPost, category: value })}
                    >
                      <SelectTrigger className="mt-1 font-sans">
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent>
                        {staticData.categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.title} className="font-sans">
                            {cat.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="font-sans">Excerpt (optional)</Label>
                    <Input
                      value={newPost.excerpt}
                      onChange={(e) => setNewPost({ ...newPost, excerpt: e.target.value })}
                      placeholder="Brief summary of the post..."
                      className="mt-1 font-sans"
                    />
                  </div>

                  <div>
                    <Label className="font-sans">Content *</Label>
                    <Textarea
                      value={newPost.content}
                      onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                      placeholder="Write your post content here..."
                      className="mt-1 font-serif min-h-[300px]"
                    />
                  </div>

                  <div>
                    <Label className="font-sans">Tags (comma-separated)</Label>
                    <Input
                      value={newPost.tags}
                      onChange={(e) => setNewPost({ ...newPost, tags: e.target.value })}
                      placeholder="tag1, tag2, tag3"
                      className="mt-1 font-sans"
                    />
                  </div>

                  {/* Schedule Post */}
                  <div className="border-t pt-4">
                    <div className="flex items-center gap-4 mb-3">
                      <Clock className="w-5 h-5 text-gray-500" />
                      <Label className="font-sans font-medium">Schedule for later (optional)</Label>
                    </div>
                    <div className="flex items-center gap-4">
                      <Input
                        type="datetime-local"
                        value={newPost.scheduledAt || ''}
                        onChange={(e) => setNewPost({ ...newPost, scheduledAt: e.target.value })}
                        min={new Date().toISOString().slice(0, 16)}
                        className="font-sans max-w-xs"
                      />
                      {newPost.scheduledAt && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setNewPost({ ...newPost, scheduledAt: null })}
                          className="text-gray-500"
                        >
                          Clear
                        </Button>
                      )}
                    </div>
                    {newPost.scheduledAt && (
                      <p className="text-sm text-amber-600 mt-2 font-sans">
                        <Calendar className="w-4 h-4 inline mr-1" />
                        Post will be published on {new Date(newPost.scheduledAt).toLocaleString('en-GB')}
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end gap-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setNewPost({ title: '', excerpt: '', content: '', category: '', tags: '' })}
                      className="font-sans"
                    >
                      Clear
                    </Button>
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
                    >
                      {submitting ? 'Publishing...' : 'Publish post'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Manage Posts Tab */}
          {activeTab === 'posts' && (
            <div>
              {loading ? (
                <div className="text-center py-12">
                  <div className="w-8 h-8 border-4 border-[#B8860B] border-t-transparent rounded-full animate-spin mx-auto"></div>
                </div>
              ) : posts.length === 0 ? (
                <Card className="border-2">
                  <CardContent className="py-12 text-center">
                    <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600 font-serif">No posts yet</p>
                    <Button 
                      onClick={() => setActiveTab('create')}
                      className="mt-4 bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Create first post
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {posts.map((post) => (
                    <Card key={post.post_id} className="border-2">
                      <CardContent className="py-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge className="font-sans">{post.category}</Badge>
                              {post.is_published ? (
                                <Badge className="bg-green-100 text-green-800 font-sans">
                                  <Eye className="w-3 h-3 mr-1" />
                                  Published
                                </Badge>
                              ) : (
                                <Badge className="bg-yellow-100 text-yellow-800 font-sans">
                                  <EyeOff className="w-3 h-3 mr-1" />
                                  Draft
                                </Badge>
                              )}
                            </div>
                            <h3 className="font-bold text-gray-900 font-sans">{post.title}</h3>
                            <p className="text-gray-600 text-sm font-serif">{post.excerpt}</p>
                            <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                              <span className="font-sans">{post.like_count || 0} likes</span>
                              <span className="font-sans">{post.comment_count || 0} comments</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => navigate(`/post/${post.post_id}`)}
                              className="text-gray-600"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeletePost(post.post_id)}
                              className="text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Members Tab */}
          {activeTab === 'members' && (
            <div data-testid="members-tab">
              <h2 className="text-2xl font-bold mb-6 font-sans">Member management</h2>
              <p className="text-gray-600 mb-6 font-serif">
                Manage user accounts, roles, and permissions.
              </p>
              
              {membersLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 text-[#B8860B] animate-spin" />
                </div>
              ) : members.length === 0 ? (
                <Card className="border-2">
                  <CardContent className="py-12 text-center">
                    <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-600 font-sans">No members found</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {/* Error/Success Messages */}
                  {error && (
                    <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg">
                      <AlertCircle className="w-5 h-5" />
                      <span className="font-sans text-sm">{error}</span>
                    </div>
                  )}
                  {success && (
                    <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg">
                      <CheckCircle className="w-5 h-5" />
                      <span className="font-sans text-sm">{success}</span>
                    </div>
                  )}

                  {/* Stats Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    <Card className="border-2">
                      <CardContent className="pt-6 text-center">
                        <p className="text-3xl font-bold text-gray-900">{members.length}</p>
                        <p className="text-sm text-gray-500 font-sans">Total members</p>
                      </CardContent>
                    </Card>
                    <Card className="border-2">
                      <CardContent className="pt-6 text-center">
                        <p className="text-3xl font-bold text-green-600">{members.filter(m => m.role === 'admin').length}</p>
                        <p className="text-sm text-gray-500 font-sans">Admins</p>
                      </CardContent>
                    </Card>
                    <Card className="border-2">
                      <CardContent className="pt-6 text-center">
                        <p className="text-3xl font-bold text-blue-600">{members.filter(m => m.role === 'author').length}</p>
                        <p className="text-sm text-gray-500 font-sans">Authors</p>
                      </CardContent>
                    </Card>
                    <Card className="border-2">
                      <CardContent className="pt-6 text-center">
                        <p className="text-3xl font-bold text-amber-600">{members.filter(m => m.membership_tier === 'premium' || m.membership_tier === 'supporter').length}</p>
                        <p className="text-sm text-gray-500 font-sans">Paid members</p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Members List */}
                  {members.map((member) => (
                    <Card 
                      key={member.user_id} 
                      className={`border-2 ${member.is_suspended ? 'border-red-200 bg-red-50' : ''}`}
                    >
                      <CardContent className="pt-6">
                        <div className="flex justify-between items-start">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-[#B8860B] flex items-center justify-center text-white font-bold">
                              {member.name?.charAt(0) || '?'}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="font-bold text-lg font-sans">{member.name}</h3>
                                {member.is_suspended && (
                                  <Badge className="bg-red-100 text-red-800 font-sans">Suspended</Badge>
                                )}
                              </div>
                              <p className="text-gray-500 text-sm font-sans">{member.email}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge className={`font-sans ${
                                  member.role === 'admin' ? 'bg-red-100 text-red-800' :
                                  member.role === 'author' ? 'bg-blue-100 text-blue-800' :
                                  'bg-gray-100 text-gray-600'
                                }`}>
                                  {member.role || 'user'}
                                </Badge>
                                <Badge className={`font-sans ${
                                  member.membership_tier === 'premium' ? 'bg-purple-100 text-purple-800' :
                                  member.membership_tier === 'supporter' ? 'bg-amber-100 text-amber-800' :
                                  'bg-gray-100 text-gray-600'
                                }`}>
                                  {member.membership_tier || 'free'}
                                </Badge>
                                <Badge className={`font-sans ${
                                  member.auth_provider === 'google' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                                }`}>
                                  {member.auth_provider === 'google' ? 'Google' : 'Email'}
                                </Badge>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex flex-col gap-2">
                            {/* Role selector */}
                            <Select
                              value={member.role || 'user'}
                              onValueChange={(value) => handleUpdateUserRole(member.user_id, value)}
                              disabled={member.user_id === user.user_id || memberActionLoading === member.user_id}
                            >
                              <SelectTrigger className="w-28 h-8 font-sans text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="user" className="font-sans text-xs">User</SelectItem>
                                <SelectItem value="author" className="font-sans text-xs">Author</SelectItem>
                                <SelectItem value="admin" className="font-sans text-xs">Admin</SelectItem>
                              </SelectContent>
                            </Select>

                            <div className="flex gap-1">
                              {/* Reset password (only for non-Google users) */}
                              {member.auth_provider !== 'google' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setResetPasswordUserId(member.user_id)}
                                  disabled={memberActionLoading === member.user_id}
                                  className="h-8 px-2"
                                  title="Reset password"
                                >
                                  <Key className="w-4 h-4 text-blue-600" />
                                </Button>
                              )}
                              
                              {/* Suspend/Unsuspend */}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleSuspendUser(member.user_id)}
                                disabled={member.user_id === user.user_id || memberActionLoading === member.user_id}
                                className="h-8 px-2"
                                title={member.is_suspended ? 'Unsuspend user' : 'Suspend user'}
                              >
                                {member.is_suspended ? (
                                  <Shield className="w-4 h-4 text-green-600" />
                                ) : (
                                  <Ban className="w-4 h-4 text-amber-600" />
                                )}
                              </Button>
                              
                              {/* Delete */}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteUser(member.user_id, member.name)}
                                disabled={member.user_id === user.user_id || member.role === 'admin' || memberActionLoading === member.user_id}
                                className="h-8 px-2"
                                title="Delete user"
                              >
                                <UserX className="w-4 h-4 text-red-600" />
                              </Button>
                            </div>
                          </div>
                        </div>

                        {/* Password Reset Form */}
                        {resetPasswordUserId === member.user_id && (
                          <div className="mt-4 p-4 bg-gray-50 rounded-lg border">
                            <h4 className="font-medium text-sm mb-2 font-sans">Reset password for {member.name}</h4>
                            <div className="flex gap-2">
                              <Input
                                type="password"
                                placeholder="New password (min 8 characters)"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className="flex-1 font-sans h-9"
                              />
                              <Button
                                size="sm"
                                onClick={() => handleResetPassword(member.user_id)}
                                disabled={memberActionLoading === member.user_id}
                                className="bg-blue-600 hover:bg-blue-700 text-white font-sans"
                              >
                                {memberActionLoading === member.user_id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  'Reset'
                                )}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setResetPasswordUserId(null);
                                  setNewPassword('');
                                }}
                                className="font-sans"
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Moderation Tab */}
          {activeTab === 'moderation' && (
            <div data-testid="moderation-tab">
              <h2 className="text-2xl font-bold mb-6 font-sans">Post moderation queue</h2>
              {moderationLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 text-[#B8860B] animate-spin" />
                </div>
              ) : moderationQueue.length === 0 ? (
                <Card className="border-2">
                  <CardContent className="py-12 text-center">
                    <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
                    <p className="text-gray-600 font-sans">No posts pending review</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {moderationQueue.map((post) => (
                    <Card key={post.post_id} className="border-2">
                      <CardContent className="pt-6">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <Badge className="bg-amber-100 text-amber-800 mb-2 font-sans">
                              Pending review
                            </Badge>
                            <h3 className="font-bold text-lg font-sans">{post.title}</h3>
                            <p className="text-gray-600 text-sm font-sans mb-2">
                              by {post.author_name} • {post.category}
                            </p>
                            <p className="text-gray-600 font-serif">{post.excerpt}</p>
                          </div>
                          <div className="flex gap-2 ml-4">
                            <Button
                              size="sm"
                              onClick={() => handleReviewPost(post.post_id, 'approve')}
                              className="bg-green-600 hover:bg-green-700 text-white font-sans"
                            >
                              <CheckCircle className="w-4 h-4 mr-1" /> Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleReviewPost(post.post_id, 'reject')}
                              className="text-red-600 border-red-300 hover:bg-red-50 font-sans"
                            >
                              <XCircle className="w-4 h-4 mr-1" /> Reject
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Authors Tab */}
          {activeTab === 'authors' && (
            <div data-testid="authors-tab">
              <h2 className="text-2xl font-bold mb-6 font-sans">Author applications</h2>
              {applicationsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 text-[#B8860B] animate-spin" />
                </div>
              ) : authorApplications.length === 0 ? (
                <Card className="border-2">
                  <CardContent className="py-12 text-center">
                    <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-600 font-sans">No pending author applications</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {authorApplications.map((app) => (
                    <Card key={app.application_id} className="border-2">
                      <CardContent className="pt-6">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h3 className="font-bold text-lg font-sans">{app.user_name}</h3>
                            <p className="text-gray-500 text-sm font-sans">{app.user_email}</p>
                          </div>
                          <Badge className="bg-amber-100 text-amber-800 font-sans">Pending</Badge>
                        </div>
                        <div className="mb-4">
                          <h4 className="font-medium text-sm text-gray-700 mb-1 font-sans">Why they want to write:</h4>
                          <p className="text-gray-600 font-serif text-sm">{app.reason}</p>
                        </div>
                        <div className="mb-4">
                          <h4 className="font-medium text-sm text-gray-700 mb-1 font-sans">Writing sample:</h4>
                          <p className="text-gray-600 font-serif text-sm line-clamp-4">{app.writing_sample}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleReviewApplication(app.application_id, 'approve')}
                            className="bg-green-600 hover:bg-green-700 text-white font-sans"
                          >
                            <CheckCircle className="w-4 h-4 mr-1" /> Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleReviewApplication(app.application_id, 'reject')}
                            className="text-red-600 border-red-300 hover:bg-red-50 font-sans"
                          >
                            <XCircle className="w-4 h-4 mr-1" /> Reject
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Analytics Tab */}
          {activeTab === 'analytics' && (
            <div data-testid="analytics-tab">
              <h2 className="text-2xl font-bold mb-6 font-sans">Site analytics</h2>
              <AnalyticsDashboard isAdmin={true} />
            </div>
          )}

          {/* Social Media Tab */}
          {activeTab === 'social' && (
            <div data-testid="social-tab">
              <h2 className="text-2xl font-bold mb-6 font-sans">Social media auto-posting</h2>
              <p className="text-gray-600 mb-6 font-serif">
                Configure your social media accounts to automatically share new posts when published.
              </p>
              {socialLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 text-[#B8860B] animate-spin" />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                    {socialPlatforms.map((platform) => (
                      <Card key={platform.id} className={`border-2 ${platform.is_configured ? 'border-green-200' : ''}`}>
                        <CardContent className="pt-6">
                          <div className="flex items-center justify-between mb-4">
                            <h3 className="font-bold font-sans capitalize">{platform.name}</h3>
                            <Badge className={`${platform.is_configured ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'} font-sans`}>
                              {platform.is_configured ? 'Connected' : 'Not configured'}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-500 font-sans">
                            {platform.is_configured 
                              ? 'Posts will be shared automatically'
                              : 'Enter credentials below to enable'}
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* Social Credentials Form */}
                  <Card className="border-2">
                    <CardHeader>
                      <CardTitle className="font-sans">API credentials</CardTitle>
                      <CardDescription className="font-serif">
                        Enter your social media API keys. Credentials are securely stored and masked.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {socialSuccess && (
                        <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg mb-4">
                          <CheckCircle className="w-5 h-5" />
                          <span className="font-sans text-sm">{socialSuccess}</span>
                        </div>
                      )}
                      
                      <div className="space-y-6">
                        {/* Twitter/X */}
                        <div className="border-b pb-6">
                          <h4 className="font-bold text-gray-900 mb-4 font-sans">Twitter/X</h4>
                          <div className="grid md:grid-cols-2 gap-4">
                            <div>
                              <Label className="font-sans text-sm">API Key</Label>
                              <Input
                                type="password"
                                placeholder={socialCredentials.twitter_api_key || "Enter API key"}
                                onChange={(e) => setSocialCredentials(prev => ({...prev, twitter_api_key: e.target.value}))}
                                className="mt-1 font-sans"
                              />
                            </div>
                            <div>
                              <Label className="font-sans text-sm">API Secret</Label>
                              <Input
                                type="password"
                                placeholder={socialCredentials.twitter_api_secret || "Enter API secret"}
                                onChange={(e) => setSocialCredentials(prev => ({...prev, twitter_api_secret: e.target.value}))}
                                className="mt-1 font-sans"
                              />
                            </div>
                            <div>
                              <Label className="font-sans text-sm">Access Token</Label>
                              <Input
                                type="password"
                                placeholder={socialCredentials.twitter_access_token || "Enter access token"}
                                onChange={(e) => setSocialCredentials(prev => ({...prev, twitter_access_token: e.target.value}))}
                                className="mt-1 font-sans"
                              />
                            </div>
                            <div>
                              <Label className="font-sans text-sm">Access Secret</Label>
                              <Input
                                type="password"
                                placeholder={socialCredentials.twitter_access_secret || "Enter access secret"}
                                onChange={(e) => setSocialCredentials(prev => ({...prev, twitter_access_secret: e.target.value}))}
                                className="mt-1 font-sans"
                              />
                            </div>
                          </div>
                        </div>

                        {/* LinkedIn */}
                        <div className="border-b pb-6">
                          <h4 className="font-bold text-gray-900 mb-4 font-sans">LinkedIn</h4>
                          <div className="grid md:grid-cols-2 gap-4">
                            <div>
                              <Label className="font-sans text-sm">Access Token</Label>
                              <Input
                                type="password"
                                placeholder={socialCredentials.linkedin_access_token || "Enter access token"}
                                onChange={(e) => setSocialCredentials(prev => ({...prev, linkedin_access_token: e.target.value}))}
                                className="mt-1 font-sans"
                              />
                            </div>
                            <div>
                              <Label className="font-sans text-sm">Organisation ID (optional)</Label>
                              <Input
                                placeholder={socialCredentials.linkedin_org_id || "Enter org ID for company pages"}
                                onChange={(e) => setSocialCredentials(prev => ({...prev, linkedin_org_id: e.target.value}))}
                                className="mt-1 font-sans"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Bluesky */}
                        <div className="border-b pb-6">
                          <h4 className="font-bold text-gray-900 mb-4 font-sans">Bluesky</h4>
                          <div className="grid md:grid-cols-2 gap-4">
                            <div>
                              <Label className="font-sans text-sm">Handle (e.g. @you.bsky.social)</Label>
                              <Input
                                placeholder={socialCredentials.bluesky_handle || "Enter handle"}
                                onChange={(e) => setSocialCredentials(prev => ({...prev, bluesky_handle: e.target.value}))}
                                className="mt-1 font-sans"
                              />
                            </div>
                            <div>
                              <Label className="font-sans text-sm">App Password</Label>
                              <Input
                                type="password"
                                placeholder={socialCredentials.bluesky_app_password || "Enter app password"}
                                onChange={(e) => setSocialCredentials(prev => ({...prev, bluesky_app_password: e.target.value}))}
                                className="mt-1 font-sans"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Mastodon */}
                        <div className="border-b pb-6">
                          <h4 className="font-bold text-gray-900 mb-4 font-sans">Mastodon</h4>
                          <div className="grid md:grid-cols-2 gap-4">
                            <div>
                              <Label className="font-sans text-sm">Instance URL (e.g. mastodon.social)</Label>
                              <Input
                                placeholder={socialCredentials.mastodon_instance || "Enter instance URL"}
                                onChange={(e) => setSocialCredentials(prev => ({...prev, mastodon_instance: e.target.value}))}
                                className="mt-1 font-sans"
                              />
                            </div>
                            <div>
                              <Label className="font-sans text-sm">Access Token</Label>
                              <Input
                                type="password"
                                placeholder={socialCredentials.mastodon_access_token || "Enter access token"}
                                onChange={(e) => setSocialCredentials(prev => ({...prev, mastodon_access_token: e.target.value}))}
                                className="mt-1 font-sans"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Instagram */}
                        <div>
                          <h4 className="font-bold text-gray-900 mb-4 font-sans">Instagram</h4>
                          <div className="grid md:grid-cols-2 gap-4">
                            <div>
                              <Label className="font-sans text-sm">Access Token</Label>
                              <Input
                                type="password"
                                placeholder={socialCredentials.instagram_access_token || "Enter access token"}
                                onChange={(e) => setSocialCredentials(prev => ({...prev, instagram_access_token: e.target.value}))}
                                className="mt-1 font-sans"
                              />
                            </div>
                            <div>
                              <Label className="font-sans text-sm">Business Account ID</Label>
                              <Input
                                placeholder={socialCredentials.instagram_business_id || "Enter business account ID"}
                                onChange={(e) => setSocialCredentials(prev => ({...prev, instagram_business_id: e.target.value}))}
                                className="mt-1 font-sans"
                              />
                            </div>
                          </div>
                          <p className="text-xs text-gray-500 mt-2 font-sans">Requires a Facebook Business account connected to Instagram</p>
                        </div>
                      </div>

                      <div className="flex justify-end mt-6">
                        <Button
                          onClick={async () => {
                            setSavingSocial(true);
                            setSocialSuccess('');
                            try {
                              await socialApi.updateCredentials(socialCredentials);
                              setSocialSuccess('Credentials saved successfully!');
                              // Refresh platforms status
                              const platformsData = await socialApi.getPlatforms();
                              setSocialPlatforms(platformsData.platforms || []);
                            } catch (err) {
                              setError(err.message);
                            } finally {
                              setSavingSocial(false);
                            }
                          }}
                          disabled={savingSocial}
                          className="bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
                        >
                          <Save className="w-4 h-4 mr-2" />
                          {savingSocial ? 'Saving...' : 'Save credentials'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </>
              )}
            </div>
          )}

          {/* Payments Tab */}
          {activeTab === 'payments' && (
            <div data-testid="payments-tab">
              <h2 className="text-2xl font-bold mb-6 font-sans">Payment settings</h2>
              <p className="text-gray-600 mb-6 font-serif">
                Configure your Stripe API key to accept payments for memberships and tips.
              </p>
              
              {stripeLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 text-[#B8860B] animate-spin" />
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Current Status */}
                  <Card className={`border-2 ${stripeSettings.is_configured ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'}`}>
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <CreditCard className={`w-8 h-8 ${stripeSettings.is_configured ? 'text-green-600' : 'text-amber-600'}`} />
                          <div>
                            <h3 className="font-bold font-sans">
                              {stripeSettings.is_configured ? 'Stripe connected' : 'Stripe not configured'}
                            </h3>
                            <p className="text-sm text-gray-600 font-sans">
                              {stripeSettings.is_configured 
                                ? `Using ${stripeSettings.is_live ? 'LIVE' : 'TEST'} mode` 
                                : 'Add your API key to accept payments'}
                            </p>
                          </div>
                        </div>
                        <Badge className={`${stripeSettings.is_configured 
                          ? (stripeSettings.is_live ? 'bg-green-600 text-white' : 'bg-amber-500 text-white') 
                          : 'bg-gray-200 text-gray-600'} font-sans`}>
                          {stripeSettings.is_configured 
                            ? (stripeSettings.is_live ? 'Live' : 'Test mode') 
                            : 'Not set'}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Stripe API Key Form */}
                  <Card className="border-2">
                    <CardHeader>
                      <CardTitle className="font-sans">Stripe API key</CardTitle>
                      <CardDescription className="font-serif">
                        Enter your Stripe secret key. You can find this in your{' '}
                        <a 
                          href="https://dashboard.stripe.com/apikeys" 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-[#B8860B] underline"
                        >
                          Stripe Dashboard
                        </a>.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {stripeSuccess && (
                        <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg mb-4">
                          <CheckCircle className="w-5 h-5" />
                          <span className="font-sans text-sm">{stripeSuccess}</span>
                        </div>
                      )}
                      {stripeError && (
                        <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg mb-4">
                          <AlertCircle className="w-5 h-5" />
                          <span className="font-sans text-sm">{stripeError}</span>
                        </div>
                      )}

                      <div className="space-y-4">
                        <div>
                          <Label className="font-sans">Secret key</Label>
                          <Input
                            type="password"
                            value={stripeKey}
                            onChange={(e) => setStripeKey(e.target.value)}
                            placeholder={stripeSettings.stripe_api_key || "sk_test_... or sk_live_..."}
                            className="mt-1 font-mono"
                          />
                          <p className="text-xs text-gray-500 mt-1 font-sans">
                            Starts with <code className="bg-gray-100 px-1 rounded">sk_test_</code> for test mode or <code className="bg-gray-100 px-1 rounded">sk_live_</code> for production
                          </p>
                        </div>

                        <div className="flex justify-end">
                          <Button
                            onClick={async () => {
                              setStripeSaving(true);
                              setStripeSuccess('');
                              setStripeError('');
                              try {
                                const result = await stripeSettingsApi.update(stripeKey);
                                if (result.updated) {
                                  setStripeSuccess(result.message);
                                  // Refresh settings
                                  const data = await stripeSettingsApi.get();
                                  setStripeSettings(data);
                                  setStripeKey(data.stripe_api_key || '');
                                } else {
                                  setStripeError('No changes made');
                                }
                              } catch (err) {
                                setStripeError(err.message || 'Failed to save Stripe key');
                              } finally {
                                setStripeSaving(false);
                              }
                            }}
                            disabled={stripeSaving || !stripeKey || stripeKey.includes('••••')}
                            className="bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
                          >
                            <Save className="w-4 h-4 mr-2" />
                            {stripeSaving ? 'Saving...' : 'Save API key'}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Membership Tiers Info */}
                  <Card className="border-2">
                    <CardHeader>
                      <CardTitle className="font-sans">Membership tiers</CardTitle>
                      <CardDescription className="font-serif">
                        Current pricing for your membership plans
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                          <h4 className="font-bold text-blue-900 font-sans">Supporter</h4>
                          <p className="text-2xl font-bold text-blue-700 mt-1">£3<span className="text-sm font-normal">/month</span></p>
                          <p className="text-sm text-blue-600 mt-2 font-sans">Access to premium content</p>
                        </div>
                        <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                          <h4 className="font-bold text-amber-900 font-sans">Premium</h4>
                          <p className="text-2xl font-bold text-amber-700 mt-1">£7<span className="text-sm font-normal">/month</span></p>
                          <p className="text-sm text-amber-600 mt-2 font-sans">All features + member directory</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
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

export default AdminPage;
