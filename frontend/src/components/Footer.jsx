import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { newsletterApi, socialApi } from '../services/api';
import { Input } from './ui/input';
import { Button } from './ui/button';
import LoginModal from './LoginModal';
import { MessageSquare, Home, LogIn, LayoutDashboard, Loader2, CheckCircle, Rss, Mail, Linkedin, Facebook, Instagram } from 'lucide-react';

// X (Twitter) icon component
const XIcon = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const navigate = useNavigate();
  const { isAuthenticated, checkAuth } = useAuth();
  const [email, setEmail] = useState('');
  const [subStatus, setSubStatus] = useState('idle');
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [socialUrls, setSocialUrls] = useState({});

  // Fetch social URLs on mount
  useEffect(() => {
    const fetchSocialUrls = async () => {
      try {
        const creds = await socialApi.getCredentials();
        setSocialUrls(creds || {});
      } catch (_err) {
        // Social URLs not configured yet
      }
    };
    fetchSocialUrls();
  }, []);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubStatus('loading');
    try {
      await newsletterApi.subscribe(email);
      setSubStatus('success');
      setEmail('');
    } catch {
      setSubStatus('error');
    }
  };

  const footerLinks = [
    {
      title: 'Navigate',
      links: [
        { label: 'Articles', href: '#posts' },
        { label: 'Polls', href: '/polls' },
        { label: 'Pricing', href: '/pricing' },
        { label: 'About', href: '#about' },
        { label: 'Contact', href: '#contact' }
      ]
    },
    {
      title: 'Categories',
      links: [
        { label: 'Rants & vents', href: '#posts' },
        { label: 'Life observations', href: '#posts' },
        { label: 'Unpopular opinions', href: '#posts' },
        { label: 'Stories', href: '#posts' }
      ]
    },
    {
      title: 'Legal',
      links: [
        { label: 'Privacy', href: '/privacy' },
        { label: 'Terms', href: '/terms' },
        { label: 'Cookies', href: '/cookies' }
      ]
    }
  ];

  const socialLinks = [
    { icon: XIcon, url: socialUrls.x_url, label: 'X' },
    { icon: Linkedin, url: socialUrls.linkedin_url, label: 'LinkedIn' },
    { icon: Facebook, url: socialUrls.facebook_url, label: 'Facebook' },
    { icon: Instagram, url: socialUrls.instagram_url, label: 'Instagram' }
  ].filter(link => link.url);

  const handleLinkClick = (href) => {
    if (href === '#') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (href.startsWith('#')) {
      document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
    } else if (href.startsWith('/')) {
      navigate(href);
    } else {
      window.location.href = href;
    }
  };

  return (
    <footer className="bg-gray-900 text-white py-16 px-6">
      <div className="max-w-7xl mx-auto">
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 mb-12">
          {/* Brand Section */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                <MessageSquare className="w-6 h-6 text-gray-900" />
              </div>
              <span className="text-2xl font-bold font-serif">Irked</span>
            </div>
            <p className="text-gray-400 leading-relaxed mb-6 font-serif">
              A space for honest expression and authentic voices. Share your unfiltered thoughts, frustrations, and observations about the world around us.
            </p>
            
            {/* Newsletter Signup */}
            <div className="mb-6">
              <p className="text-sm text-gray-400 mb-2 font-sans">Get new posts in your inbox</p>
              {subStatus === 'success' ? (
                <div className="flex items-center gap-2 text-green-400">
                  <CheckCircle className="w-4 h-4" />
                  <span className="text-sm font-sans">Subscribed!</span>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="flex gap-2">
                  <Input
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 font-sans h-9 flex-1"
                    disabled={subStatus === 'loading'}
                    data-testid="footer-newsletter-email"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={subStatus === 'loading'}
                    className="bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans px-4"
                    data-testid="footer-newsletter-submit"
                  >
                    {subStatus === 'loading' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Mail className="w-4 h-4" />
                    )}
                  </Button>
                </form>
              )}
            </div>
            
            <div className="flex gap-4">
              {socialLinks.map((social) => {
                const Icon = social.icon;
                return (
                  <button
                    key={social.label}
                    onClick={() => handleLinkClick(social.href)}
                    className="w-10 h-10 bg-gray-800 hover:bg-[#B8860B] rounded-lg flex items-center justify-center transition-colors duration-300"
                    aria-label={social.label}
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                );
              })}
              {/* RSS Feed Link */}
              <a
                href="/api/feed/rss"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-gray-800 hover:bg-[#B8860B] rounded-lg flex items-center justify-center transition-colors duration-300"
                aria-label="RSS Feed"
                title="Subscribe via RSS feed reader"
                data-testid="rss-feed-link"
              >
                <Rss className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Footer Links */}
          <div>
            <h3 className="font-bold text-lg mb-4 font-sans">Navigate</h3>
            <ul className="space-y-3">
              <li>
                <button
                  onClick={() => handleLinkClick('#')}
                  className="text-gray-400 hover:text-[#B8860B] transition-colors duration-200 font-sans"
                  aria-label="Home"
                >
                  <Home className="w-5 h-5" />
                </button>
              </li>
              {footerLinks[0].links.map((link) => (
                <li key={link.label}>
                  <button
                    onClick={() => handleLinkClick(link.href)}
                    className="text-gray-400 hover:text-[#B8860B] transition-colors duration-200 font-sans"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
              <li>
                {isAuthenticated ? (
                  <button
                    onClick={() => navigate('/dashboard')}
                    className="text-gray-400 hover:text-[#B8860B] transition-colors duration-200 font-sans flex items-center gap-2"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    Dashboard
                  </button>
                ) : (
                  <button
                    onClick={() => setIsLoginOpen(true)}
                    className="text-gray-400 hover:text-[#B8860B] transition-colors duration-200 font-sans flex items-center gap-2"
                    data-testid="footer-login-button"
                  >
                    <LogIn className="w-4 h-4" />
                    Sign in
                  </button>
                )}
              </li>
            </ul>
          </div>

          {footerLinks.slice(1).map((section) => (
            <div key={section.title}>
              <h3 className="font-bold text-lg mb-4 font-sans">{section.title}</h3>
              <ul className="space-y-3">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <button
                      onClick={() => handleLinkClick(link.href)}
                      className="text-gray-400 hover:text-[#B8860B] transition-colors duration-200 font-sans"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Social Links */}
        {socialLinks.length > 0 && (
          <div className="flex justify-center gap-4 mb-8">
            {socialLinks.map((social) => {
              const Icon = social.icon;
              return (
                <a
                  key={social.label}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center text-gray-400 hover:bg-[#B8860B] hover:text-white transition-colors"
                  aria-label={social.label}
                >
                  <Icon className="w-5 h-5" />
                </a>
              );
            })}
          </div>
        )}

        {/* Bottom Bar */}
        <div className="border-t border-gray-800 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-gray-400 text-sm font-sans">
              © {currentYear} Irked. All rights reserved.
            </p>
            <p className="text-gray-400 text-sm font-serif">
              Made with honesty and a bit of frustration.
            </p>
          </div>
        </div>
      </div>

      {/* Login Modal */}
      <LoginModal 
        isOpen={isLoginOpen} 
        onClose={() => setIsLoginOpen(false)} 
        onSuccess={async () => {
          await checkAuth();
          navigate('/dashboard');
        }}
      />
    </footer>
  );
};

export default Footer;