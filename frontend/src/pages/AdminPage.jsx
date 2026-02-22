import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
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
import { postsApi, adminApi, settingsApi } from '../services/api';
import { staticData } from '../services/api';
import { 
  Plus, FileText, Users, BarChart3, MessageCircle, 
  Eye, EyeOff, Trash2, Edit, AlertCircle, ShieldCheck, Settings, Save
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
    tags: ''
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
        is_published: true
      };
      
      const created = await postsApi.create(postData);
      setPosts([created, ...posts]);
      setNewPost({ title: '', excerpt: '', content: '', category: '', tags: '' });
      setSuccess('Post created successfully!');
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
    { id: 'settings', label: 'Site settings', icon: Settings },
    { id: 'stats', label: 'Statistics', icon: BarChart3 }
  ];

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
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default AdminPage;
