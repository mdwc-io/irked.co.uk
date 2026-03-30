import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { paymentsApi } from '../services/api';
import { 
  Check, X, Crown, Star, Sparkles, 
  MessageCircle, Headphones, Users, BarChart3, Vote, Shield
} from 'lucide-react';

const PricingPage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [loadingTier, setLoadingTier] = React.useState(null);

  const currentTier = user?.membership_tier || 'free';

  const handleSubscribe = async (tier) => {
    if (!isAuthenticated) {
      // Redirect to sign in
      navigate('/?login=true');
      return;
    }

    if (tier === 'free') return;

    setLoadingTier(tier);
    try {
      const { checkout_url } = await paymentsApi.createSubscription(tier);
      window.location.href = checkout_url;
    } catch (err) {
      // Error: Failed to create checkout: - handled silently
      alert('Failed to start checkout. Please try again.');
    } finally {
      setLoadingTier(null);
    }
  };

  const tiers = [
    {
      id: 'free',
      name: 'Free',
      price: '£0',
      period: 'forever',
      description: 'Join the conversation',
      badge: null,
      badgeColor: '',
      features: [
        { text: 'Read all public posts', included: true },
        { text: 'Comment on posts', included: true },
        { text: 'Newsletter subscription', included: true },
        { text: 'Write rants (via /rant)', included: true },
        { text: 'Premium posts', included: false, tier: 'Supporter' },
        { text: 'Special reactions', included: false, tier: 'Supporter' },
        { text: 'Ad-free experience', included: false, tier: 'Supporter' },
        { text: 'Member directory', included: false, tier: 'Premium' },
        { text: 'Audio rants (TTS)', included: false, tier: 'Premium' },
        { text: 'Exclusive polls', included: false, tier: 'Premium' },
      ],
      cta: currentTier === 'free' ? 'Current plan' : 'Downgrade',
      ctaDisabled: currentTier === 'free',
      popular: false
    },
    {
      id: 'supporter',
      name: 'Supporter',
      price: '£3',
      period: '/month',
      description: 'Support the site + unlock premium reads',
      badge: 'Supporter',
      badgeColor: 'bg-blue-100 text-blue-700',
      features: [
        { text: 'Read all public posts', included: true },
        { text: 'Comment on posts', included: true },
        { text: 'Newsletter subscription', included: true },
        { text: 'Write rants (via /rant)', included: true },
        { text: 'Premium posts', included: true, tier: 'Supporter' },
        { text: 'Special reactions', included: true, tier: 'Supporter' },
        { text: 'Ad-free experience', included: true, tier: 'Supporter' },
        { text: 'Member directory', included: false, tier: 'Premium' },
        { text: 'Audio rants (TTS)', included: false, tier: 'Premium' },
        { text: 'Exclusive polls', included: false, tier: 'Premium' },
      ],
      cta: currentTier === 'supporter' ? 'Current plan' : 'Become a Supporter',
      ctaDisabled: currentTier === 'supporter' || currentTier === 'premium',
      popular: false
    },
    {
      id: 'premium',
      name: 'Premium',
      price: '£7',
      period: '/month',
      description: 'Full experience + community perks',
      badge: 'Premium',
      badgeColor: 'bg-amber-100 text-amber-700',
      features: [
        { text: 'Read all public posts', included: true },
        { text: 'Comment on posts', included: true },
        { text: 'Newsletter subscription', included: true },
        { text: 'Write rants (via /rant)', included: true },
        { text: 'Premium posts', included: true, tier: 'Supporter' },
        { text: 'Special reactions', included: true, tier: 'Supporter' },
        { text: 'Ad-free experience', included: true, tier: 'Supporter' },
        { text: 'Member directory', included: true, tier: 'Premium' },
        { text: 'Audio rants (TTS)', included: true, tier: 'Premium' },
        { text: 'Exclusive polls', included: true, tier: 'Premium' },
      ],
      cta: currentTier === 'premium' ? 'Current plan' : 'Go Premium',
      ctaDisabled: currentTier === 'premium',
      popular: true
    }
  ];

  const getTierBadge = (tier) => {
    if (tier === 'Supporter') {
      return <Badge className="bg-blue-100 text-blue-700 text-xs ml-2 font-sans">Supporter</Badge>;
    }
    if (tier === 'Premium') {
      return <Badge className="bg-amber-100 text-amber-700 text-xs ml-2 font-sans">Premium</Badge>;
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="pt-24 pb-16 px-6">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4 font-sans">
              Simple, honest pricing
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto font-serif">
              Choose the plan that works for you. Upgrade, downgrade, or cancel anytime.
            </p>
          </div>

          {/* Pricing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {tiers.map((tier) => (
              <Card 
                key={tier.id}
                className={`border-2 relative ${
                  tier.popular 
                    ? 'border-amber-400 shadow-lg scale-105' 
                    : 'border-gray-200'
                }`}
                data-testid={`pricing-${tier.id}`}
              >
                {tier.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-amber-500 text-white font-sans px-4 py-1">
                      <Star className="w-3 h-3 mr-1" />
                      Most popular
                    </Badge>
                  </div>
                )}
                <CardHeader className="text-center pb-4">
                  <div className="flex justify-center mb-4">
                    {tier.id === 'free' && (
                      <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                        <MessageCircle className="w-6 h-6 text-gray-600" />
                      </div>
                    )}
                    {tier.id === 'supporter' && (
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                        <Sparkles className="w-6 h-6 text-blue-600" />
                      </div>
                    )}
                    {tier.id === 'premium' && (
                      <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center">
                        <Crown className="w-6 h-6 text-amber-600" />
                      </div>
                    )}
                  </div>
                  <CardTitle className="text-2xl font-bold font-sans">{tier.name}</CardTitle>
                  <div className="mt-4">
                    <span className="text-4xl font-bold text-gray-900">{tier.price}</span>
                    <span className="text-gray-500 font-sans">{tier.period}</span>
                  </div>
                  <CardDescription className="mt-2 font-serif">{tier.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 mb-6">
                    {tier.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-3">
                        {feature.included ? (
                          <Check className="w-5 h-5 text-green-500 flex-shrink-0" />
                        ) : (
                          <X className="w-5 h-5 text-gray-300 flex-shrink-0" />
                        )}
                        <span className={`text-sm font-sans ${feature.included ? 'text-gray-700' : 'text-gray-400'}`}>
                          {feature.text}
                        </span>
                        {feature.tier && getTierBadge(feature.tier)}
                      </li>
                    ))}
                  </ul>
                  <Button
                    onClick={() => handleSubscribe(tier.id)}
                    disabled={tier.ctaDisabled || loadingTier === tier.id}
                    className={`w-full font-sans ${
                      tier.popular
                        ? 'bg-amber-500 hover:bg-amber-600 text-white'
                        : tier.ctaDisabled
                          ? 'bg-gray-100 text-gray-500'
                          : 'bg-gray-600 hover:bg-gray-900 text-white'
                    }`}
                  >
                    {loadingTier === tier.id ? 'Loading...' : tier.cta}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Feature Breakdown */}
          <div className="bg-white rounded-xl border-2 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 font-sans text-center">
              What you get with each tier
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <MessageCircle className="w-5 h-5 text-gray-600" />
                  <h3 className="font-bold text-gray-900 font-sans">Free</h3>
                </div>
                <p className="text-gray-600 text-sm font-serif">
                  Full community access. Read posts, leave comments, write your own rants, 
                  and subscribe to our newsletter. Everything you need to join the conversation.
                </p>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="w-5 h-5 text-blue-600" />
                  <h3 className="font-bold text-gray-900 font-sans">Supporter</h3>
                  <Badge className="bg-blue-100 text-blue-700 text-xs font-sans">£3/mo</Badge>
                </div>
                <p className="text-gray-600 text-sm font-serif">
                  Support independent writing and unlock premium posts. Enjoy an ad-free 
                  experience and express yourself with special reactions.
                </p>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Crown className="w-5 h-5 text-amber-600" />
                  <h3 className="font-bold text-gray-900 font-sans">Premium</h3>
                  <Badge className="bg-amber-100 text-amber-700 text-xs font-sans">£7/mo</Badge>
                </div>
                <p className="text-gray-600 text-sm font-serif">
                  The full experience. Connect with other members in the directory, 
                  listen to posts as audio, and vote in exclusive community polls.
                </p>
              </div>
            </div>
          </div>

          {/* FAQ */}
          <div className="mt-16 max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-8 font-sans text-center">
              Questions?
            </h2>
            <div className="space-y-4">
              <div className="bg-white rounded-lg border p-6">
                <h3 className="font-bold text-gray-900 mb-2 font-sans">Can I cancel anytime?</h3>
                <p className="text-gray-600 font-serif">
                  Yes! You can cancel your subscription at any time. You'll retain access 
                  until the end of your billing period.
                </p>
              </div>
              <div className="bg-white rounded-lg border p-6">
                <h3 className="font-bold text-gray-900 mb-2 font-sans">What payment methods do you accept?</h3>
                <p className="text-gray-600 font-serif">
                  We use Stripe for secure payments. You can pay with any major credit or 
                  debit card, Apple Pay, or Google Pay.
                </p>
              </div>
              <div className="bg-white rounded-lg border p-6">
                <h3 className="font-bold text-gray-900 mb-2 font-sans">Can I switch plans?</h3>
                <p className="text-gray-600 font-serif">
                  Absolutely. You can upgrade from Supporter to Premium at any time. 
                  We'll prorate the difference.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default PricingPage;
