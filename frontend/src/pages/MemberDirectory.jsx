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
import { Switch } from '../components/ui/switch';
import { membersApi } from '../services/api';
import { 
  Users, Crown, Search, ExternalLink, Twitter, 
  Linkedin, Globe, Loader2, Eye, EyeOff, Save, AlertCircle
} from 'lucide-react';

const MemberDirectory = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('browse');
  
  // Settings state
  const [showInDirectory, setShowInDirectory] = useState(false);
  const [directoryBio, setDirectoryBio] = useState('');
  const [interests, setInterests] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [saveError, setSaveError] = useState('');

  const isPremium = user?.membership_tier === 'supporter' || user?.membership_tier === 'premium';
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/', { replace: true });
      return;
    }
    
    if (!authLoading && isAuthenticated && !isPremium && !isAdmin) {
      navigate('/', { replace: true });
      return;
    }
  }, [authLoading, isAuthenticated, isPremium, isAdmin, navigate]);

  useEffect(() => {
    const fetchMembers = async () => {
      if (!isPremium && !isAdmin) return;
      
      setLoading(true);
      try {
        const data = await membersApi.getDirectory();
        setMembers(data || []);
        
        // Set current user's settings if found
        const currentMember = data.find(m => m.user_id === user?.user_id);
        if (currentMember) {
          setShowInDirectory(currentMember.show_in_directory || false);
          setDirectoryBio(currentMember.directory_bio || '');
          setInterests((currentMember.interests || []).join(', '));
        }
      } catch (err) {
        // Error: Failed to fetch members: - handled silently
      } finally {
        setLoading(false);
      }
    };
    
    if ((isPremium || isAdmin) && isAuthenticated) {
      fetchMembers();
    }
  }, [isPremium, isAdmin, isAuthenticated, user?.user_id]);

  const handleSaveSettings = async () => {
    setSaving(true);
    setSaveError('');
    setSaveSuccess('');
    
    try {
      const interestsList = interests.split(',').map(i => i.trim()).filter(i => i);
      await membersApi.updateSettings(showInDirectory, directoryBio, interestsList);
      setSaveSuccess('Settings saved successfully!');
      
      // Refresh members list
      const data = await membersApi.getDirectory();
      setMembers(data || []);
    } catch (err) {
      setSaveError(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const filteredMembers = members.filter(member => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      member.name?.toLowerCase().includes(query) ||
      member.directory_bio?.toLowerCase().includes(query) ||
      member.interests?.some(i => i.toLowerCase().includes(query))
    );
  });

  if (authLoading || (!isPremium && !isAdmin)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#B8860B] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-sans">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="pt-24 pb-16 px-6">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
              <Crown className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 font-sans">Member directory</h1>
              <p className="text-gray-600 font-sans">Connect with fellow premium members</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-8 border-b border-gray-200">
            <button
              onClick={() => setActiveTab('browse')}
              className={`flex items-center gap-2 px-4 py-3 font-sans text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'browse'
                  ? 'border-[#B8860B] text-[#B8860B]'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <Users className="w-4 h-4" />
              Browse members
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2 px-4 py-3 font-sans text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'settings'
                  ? 'border-[#B8860B] text-[#B8860B]'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              {showInDirectory ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              My visibility
            </button>
          </div>

          {/* Browse Tab */}
          {activeTab === 'browse' && (
            <div data-testid="members-directory">
              {/* Search */}
              <div className="mb-6">
                <div className="relative max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name or interests..."
                    className="pl-10 font-sans"
                  />
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 text-[#B8860B] animate-spin" />
                </div>
              ) : filteredMembers.length === 0 ? (
                <Card className="border-2">
                  <CardContent className="py-12 text-center">
                    <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-600 font-sans">
                      {searchQuery ? 'No members found matching your search' : 'No members have opted in yet'}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredMembers.map((member) => (
                    <Card key={member.user_id} className="border-2 hover:border-amber-200 transition-colors">
                      <CardContent className="pt-6">
                        <div className="flex items-start gap-4">
                          <img
                            src={member.picture || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(member.name)}
                            alt={member.name}
                            className="w-14 h-14 rounded-full object-cover border-2 border-gray-200"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-bold text-gray-900 font-sans truncate">{member.name}</h3>
                              {!member.show_in_directory && isAdmin && (
                                <Badge className="bg-gray-100 text-gray-600 text-xs font-sans">Hidden</Badge>
                              )}
                            </div>
                            <Badge className={`text-xs font-sans ${
                              member.membership_tier === 'premium' 
                                ? 'bg-amber-100 text-amber-700' 
                                : 'bg-blue-100 text-blue-700'
                            }`}>
                              <Crown className="w-3 h-3 mr-1" />
                              {member.membership_tier === 'premium' ? 'Premium' : 'Supporter'}
                            </Badge>
                          </div>
                        </div>
                        
                        {member.directory_bio && (
                          <p className="text-gray-600 text-sm font-serif mt-3 line-clamp-2">
                            {member.directory_bio}
                          </p>
                        )}
                        
                        {member.interests && member.interests.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-3">
                            {member.interests.slice(0, 4).map((interest) => (
                              <span 
                                key={interest} 
                                className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full font-sans"
                              >
                                {interest}
                              </span>
                            ))}
                            {member.interests.length > 4 && (
                              <span className="px-2 py-0.5 text-gray-400 text-xs font-sans">
                                +{member.interests.length - 4} more
                              </span>
                            )}
                          </div>
                        )}

                        {member.social_links && Object.keys(member.social_links).length > 0 && (
                          <div className="flex gap-2 mt-3 pt-3 border-t">
                            {member.social_links.twitter && (
                              <a 
                                href={`https://twitter.com/${member.social_links.twitter}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-gray-400 hover:text-blue-500 transition-colors"
                              >
                                <Twitter className="w-4 h-4" />
                              </a>
                            )}
                            {member.social_links.linkedin && (
                              <a 
                                href={member.social_links.linkedin}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-gray-400 hover:text-blue-700 transition-colors"
                              >
                                <Linkedin className="w-4 h-4" />
                              </a>
                            )}
                            {member.social_links.website && (
                              <a 
                                href={member.social_links.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-gray-400 hover:text-green-600 transition-colors"
                              >
                                <Globe className="w-4 h-4" />
                              </a>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
              
              {isAdmin && (
                <p className="text-sm text-gray-500 mt-6 font-sans">
                  <AlertCircle className="w-4 h-4 inline mr-1" />
                  As admin, you can see all {members.length} premium members including those who haven't opted in.
                </p>
              )}
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <Card className="border-2" data-testid="directory-settings">
              <CardHeader>
                <CardTitle className="font-sans">Directory visibility</CardTitle>
                <CardDescription className="font-serif">
                  Control how you appear in the member directory
                </CardDescription>
              </CardHeader>
              <CardContent>
                {saveSuccess && (
                  <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg mb-4">
                    <AlertCircle className="w-5 h-5" />
                    <span className="font-sans text-sm">{saveSuccess}</span>
                  </div>
                )}
                {saveError && (
                  <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg mb-4">
                    <AlertCircle className="w-5 h-5" />
                    <span className="font-sans text-sm">{saveError}</span>
                  </div>
                )}

                <div className="space-y-6">
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <h4 className="font-medium text-gray-900 font-sans">Show me in directory</h4>
                      <p className="text-sm text-gray-500 font-sans">
                        Allow other premium members to see your profile
                      </p>
                    </div>
                    <Switch
                      checked={showInDirectory}
                      onCheckedChange={setShowInDirectory}
                    />
                  </div>

                  <div>
                    <Label className="font-sans">Public bio</Label>
                    <Textarea
                      value={directoryBio}
                      onChange={(e) => setDirectoryBio(e.target.value)}
                      placeholder="Tell other members about yourself..."
                      className="mt-1 font-serif"
                      rows={3}
                      maxLength={300}
                    />
                    <p className="text-xs text-gray-500 mt-1 font-sans">
                      {directoryBio.length}/300 characters
                    </p>
                  </div>

                  <div>
                    <Label className="font-sans">Interests (comma-separated)</Label>
                    <Input
                      value={interests}
                      onChange={(e) => setInterests(e.target.value)}
                      placeholder="Writing, Technology, Coffee, Travel"
                      className="mt-1 font-sans"
                    />
                    <p className="text-xs text-gray-500 mt-1 font-sans">
                      Help others find you by shared interests
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      onClick={handleSaveSettings}
                      disabled={saving}
                      className="bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      {saving ? 'Saving...' : 'Save settings'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default MemberDirectory;
