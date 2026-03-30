import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { stripeSettingsApi } from '../../services/api';
import { CreditCard, AlertCircle, CheckCircle, Loader2, Save } from 'lucide-react';

const PaymentsTab = () => {
  const [stripeSettings, setStripeSettings] = useState({ 
    stripe_api_key: '', 
    is_configured: false, 
    is_live: false 
  });
  const [stripeKey, setStripeKey] = useState('');
  const [stripeLoading, setStripeLoading] = useState(true);
  const [stripeSaving, setStripeSaving] = useState(false);
  const [stripeSuccess, setStripeSuccess] = useState('');
  const [stripeError, setStripeError] = useState('');

  useEffect(() => {
    const fetchStripeSettings = async () => {
      setStripeLoading(true);
      try {
        const data = await stripeSettingsApi.get();
        setStripeSettings(data);
        setStripeKey(data.stripe_api_key || '');
      } catch (err) {
        // Error: Failed to fetch Stripe settings: - handled silently
      } finally {
        setStripeLoading(false);
      }
    };
    fetchStripeSettings();
  }, []);

  const handleSaveStripeKey = async () => {
    setStripeSaving(true);
    setStripeError('');
    setStripeSuccess('');
    try {
      const result = await stripeSettingsApi.update(stripeKey);
      setStripeSettings(prev => ({
        ...prev,
        stripe_api_key: stripeKey,
        is_configured: result.is_configured,
        is_live: result.is_live
      }));
      setStripeSuccess('Stripe API key saved successfully');
      setTimeout(() => setStripeSuccess(''), 3000);
    } catch (err) {
      setStripeError(err.message || 'Failed to save Stripe key');
    } finally {
      setStripeSaving(false);
    }
  };

  if (stripeLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-[#B8860B] animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-2">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="font-sans flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Stripe payments
              </CardTitle>
              <CardDescription className="font-serif">
                Configure Stripe to accept membership payments and tips
              </CardDescription>
            </div>
            <Badge className={`font-sans ${stripeSettings.is_configured ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
              {stripeSettings.is_configured 
                ? (stripeSettings.is_live ? 'LIVE MODE' : 'TEST MODE') 
                : 'Not configured'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {stripeError && (
            <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg">
              <AlertCircle className="w-5 h-5" />
              <span className="font-sans text-sm">{stripeError}</span>
            </div>
          )}
          {stripeSuccess && (
            <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg">
              <CheckCircle className="w-5 h-5" />
              <span className="font-sans text-sm">{stripeSuccess}</span>
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-gray-700 font-sans mb-1">
              Stripe API key (secret key)
            </label>
            <div className="flex gap-2">
              <Input
                type="password"
                value={stripeKey}
                onChange={(e) => setStripeKey(e.target.value)}
                placeholder="sk_live_... or sk_test_..."
                className="flex-1 font-sans"
              />
              <Button
                onClick={handleSaveStripeKey}
                disabled={stripeSaving || !stripeKey}
                className="bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
              >
                {stripeSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save
                  </>
                )}
              </Button>
            </div>
            <p className="text-xs text-gray-500 mt-1 font-sans">
              Get your API key from the{' '}
              <a href="https://dashboard.stripe.com/apikeys" target="_blank" rel="noopener noreferrer" className="text-[#B8860B] hover:underline">
                Stripe Dashboard
              </a>
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Membership Tiers Info */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="font-sans">Membership tiers</CardTitle>
          <CardDescription className="font-serif">
            Current pricing structure for memberships
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="p-4 border-2 rounded-lg">
              <h4 className="font-bold font-sans">Free</h4>
              <p className="text-2xl font-bold text-gray-900">£0</p>
              <p className="text-sm text-gray-500 font-sans">Forever</p>
            </div>
            <div className="p-4 border-2 border-[#B8860B] rounded-lg bg-amber-50">
              <h4 className="font-bold font-sans text-[#B8860B]">Supporter</h4>
              <p className="text-2xl font-bold text-gray-900">£3</p>
              <p className="text-sm text-gray-500 font-sans">Per month</p>
            </div>
            <div className="p-4 border-2 border-purple-300 rounded-lg bg-purple-50">
              <h4 className="font-bold font-sans text-purple-800">Premium</h4>
              <p className="text-2xl font-bold text-gray-900">£7</p>
              <p className="text-sm text-gray-500 font-sans">Per month</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentsTab;
