import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { useToast } from '../../hooks/use-toast';
import { socialApi } from '../../services/api';
import { CheckCircle, Loader2, Save } from 'lucide-react';

// Social platform credentials form component
const PlatformCredentialsForm = ({ platform, credentials, onUpdate }) => {
  const platformFields = {
    twitter: [
      { key: 'twitter_api_key', label: 'API Key', type: 'password' },
      { key: 'twitter_api_secret', label: 'API Secret', type: 'password' },
      { key: 'twitter_access_token', label: 'Access Token', type: 'password' },
      { key: 'twitter_access_secret', label: 'Access Secret', type: 'password' }
    ],
    linkedin: [
      { key: 'linkedin_access_token', label: 'Access Token', type: 'password' },
      { key: 'linkedin_org_id', label: 'Organisation ID (optional)', type: 'text' }
    ],
    bluesky: [
      { key: 'bluesky_handle', label: 'Handle (e.g. @you.bsky.social)', type: 'text' },
      { key: 'bluesky_app_password', label: 'App Password', type: 'password' }
    ],
    mastodon: [
      { key: 'mastodon_instance', label: 'Instance URL (e.g. mastodon.social)', type: 'text' },
      { key: 'mastodon_access_token', label: 'Access Token', type: 'password' }
    ],
    instagram: [
      { key: 'instagram_access_token', label: 'Access Token', type: 'password' },
      { key: 'instagram_business_id', label: 'Business Account ID', type: 'text' }
    ]
  };

  const fields = platformFields[platform] || [];
  if (fields.length === 0) return null;

  const platformNames = {
    twitter: 'Twitter/X',
    linkedin: 'LinkedIn',
    bluesky: 'Bluesky',
    mastodon: 'Mastodon',
    instagram: 'Instagram'
  };

  return (
    <div className="border-b pb-6">
      <h4 className="font-bold text-gray-900 mb-4 font-sans">{platformNames[platform]}</h4>
      <div className="grid md:grid-cols-2 gap-4">
        {fields.map((field) => (
          <div key={field.key}>
            <Label className="font-sans text-sm">{field.label}</Label>
            <Input
              type={field.type}
              placeholder={credentials[field.key] || `Enter ${field.label.toLowerCase()}`}
              onChange={(e) => onUpdate(field.key, e.target.value)}
              className="mt-1 font-sans"
            />
          </div>
        ))}
      </div>
      {platform === 'instagram' && (
        <p className="text-xs text-gray-500 mt-2 font-sans">
          Requires a Facebook Business account connected to Instagram
        </p>
      )}
    </div>
  );
};

// Platform status card component
const PlatformStatusCard = ({ platform }) => (
  <Card className={`border-2 ${platform.is_configured ? 'border-green-200' : ''}`}>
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
);

const SocialMediaTab = () => {
  const { toast } = useToast();
  const [socialPlatforms, setSocialPlatforms] = useState([]);
  const [socialLoading, setSocialLoading] = useState(false);
  const [socialCredentials, setSocialCredentials] = useState({});
  const [savingSocial, setSavingSocial] = useState(false);
  const [socialSuccess, setSocialSuccess] = useState('');
  const [error, setError] = useState('');

  const fetchSocialPlatforms = useCallback(async () => {
    setSocialLoading(true);
    try {
      const [platformsData, credsData] = await Promise.all([
        socialApi.getPlatforms(),
        socialApi.getCredentials()
      ]);
      setSocialPlatforms(platformsData.platforms || []);
      setSocialCredentials(credsData || {});
    } catch (err) {
      toast({ title: 'Failed to load social settings', variant: 'destructive' });
    } finally {
      setSocialLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchSocialPlatforms();
  }, [fetchSocialPlatforms]);

  const handleCredentialUpdate = (key, value) => {
    setSocialCredentials(prev => ({ ...prev, [key]: value }));
  };

  const handleSaveCredentials = async () => {
    setSavingSocial(true);
    setSocialSuccess('');
    setError('');
    try {
      await socialApi.updateCredentials(socialCredentials);
      setSocialSuccess('Credentials saved successfully!');
      // Refresh platforms status
      const platformsData = await socialApi.getPlatforms();
      setSocialPlatforms(platformsData.platforms || []);
    } catch (err) {
      setError(err.message || 'Failed to save credentials');
      toast({ title: 'Failed to save credentials', variant: 'destructive' });
    } finally {
      setSavingSocial(false);
    }
  };

  if (socialLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-[#B8860B] animate-spin" />
      </div>
    );
  }

  return (
    <div data-testid="social-tab">
      <h2 className="text-2xl font-bold mb-6 font-sans">Social media auto-posting</h2>
      <p className="text-gray-600 mb-6 font-serif">
        Configure your social media accounts to automatically share new posts when published.
      </p>

      {/* Platform Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {socialPlatforms.map((platform) => (
          <PlatformStatusCard key={platform.id} platform={platform} />
        ))}
      </div>

      {/* Credentials Form */}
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
            {['twitter', 'linkedin', 'bluesky', 'mastodon', 'instagram'].map((platform) => (
              <PlatformCredentialsForm
                key={platform}
                platform={platform}
                credentials={socialCredentials}
                onUpdate={handleCredentialUpdate}
              />
            ))}
          </div>

          <div className="flex justify-end mt-6">
            <Button
              onClick={handleSaveCredentials}
              disabled={savingSocial}
              className="bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
            >
              <Save className="w-4 h-4 mr-2" />
              {savingSocial ? 'Saving...' : 'Save credentials'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SocialMediaTab;
