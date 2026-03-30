import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { settingsApi } from '../../services/api';
import { AlertCircle, Save } from 'lucide-react';

const SiteSettingsTab = () => {
  const [siteSettings, setSiteSettings] = useState({
    site_name: 'Irked',
    tagline: '',
    description: '',
    author: {
      name: '',
      role: '',
      bio: '',
      image: '',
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
    },
    primary_author_email: ''
  });
  const [expertiseInput, setExpertiseInput] = useState('');
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsError, setSettingsError] = useState('');
  const [settingsSuccess, setSettingsSuccess] = useState('');
  const [initialLoad, setInitialLoad] = useState(true);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await settingsApi.get();
        if (data) {
          setSiteSettings(data);
          setExpertiseInput(data.author?.expertise?.join(', ') || '');
        }
      } catch (err) {
        // Error: Failed to fetch settings: - handled silently
      } finally {
        setInitialLoad(false);
      }
    };
    fetchSettings();
  }, []);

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
          expertise: expertiseInput.split(',').map(s => s.trim()).filter(Boolean)
        }
      };
      await settingsApi.update(updatedSettings);
      setSiteSettings(updatedSettings);
      setSettingsSuccess('Settings saved successfully!');
      setTimeout(() => setSettingsSuccess(''), 3000);
    } catch (err) {
      setSettingsError(err.message || 'Failed to save settings');
    } finally {
      setSettingsLoading(false);
    }
  };

  const updateAuthorField = (field, value) => {
    setSiteSettings(prev => ({
      ...prev,
      author: { ...prev.author, [field]: value }
    }));
  };

  const updateSocialLink = (platform, value) => {
    setSiteSettings(prev => ({
      ...prev,
      social_links: { ...prev.social_links, [platform]: value }
    }));
  };

  const updateStat = (stat, value) => {
    setSiteSettings(prev => ({
      ...prev,
      stats: { ...prev.stats, [stat]: parseInt(value) || 0 }
    }));
  };

  if (initialLoad) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-4 border-[#B8860B] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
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
  );
};

export default SiteSettingsTab;
