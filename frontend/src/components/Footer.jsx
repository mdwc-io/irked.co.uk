import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { MessageSquare, Twitter, Mail, Github, Home, LogIn, LayoutDashboard } from 'lucide-react';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const navigate = useNavigate();
  const { isAuthenticated, login } = useAuth();

  const footerLinks = [
    {
      title: 'Navigate',
      links: [
        { label: 'Posts', href: '#posts' },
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
        { label: 'Personal stories', href: '#posts' }
      ]
    },
    {
      title: 'Legal',
      links: [
        { label: 'Privacy policy', href: '/privacy' },
        { label: 'Terms of service', href: '/terms' },
        { label: 'Cookie policy', href: '/cookies' }
      ]
    }
  ];

  const socialLinks = [
    { icon: Twitter, href: '#', label: 'Twitter' },
    { icon: Mail, href: '#contact', label: 'Email' },
    { icon: Github, href: '#', label: 'GitHub' }
  ];

  const scrollToSection = (href) => {
    if (href === '#') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (href.startsWith('#')) {
      document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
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
            <div className="flex gap-4">
              {socialLinks.map((social) => {
                const Icon = social.icon;
                return (
                  <button
                    key={social.label}
                    onClick={() => scrollToSection(social.href)}
                    className="w-10 h-10 bg-gray-800 hover:bg-[#B8860B] rounded-lg flex items-center justify-center transition-colors duration-300"
                    aria-label={social.label}
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer Links */}
          <div>
            <h3 className="font-bold text-lg mb-4 font-sans">Navigate</h3>
            <ul className="space-y-3">
              <li>
                <button
                  onClick={() => scrollToSection('#')}
                  className="text-gray-400 hover:text-[#B8860B] transition-colors duration-200 font-sans"
                  aria-label="Home"
                >
                  <Home className="w-5 h-5" />
                </button>
              </li>
              {footerLinks[0].links.map((link) => (
                <li key={link.label}>
                  <button
                    onClick={() => scrollToSection(link.href)}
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
                    onClick={login}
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
                      onClick={() => scrollToSection(link.href)}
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
    </footer>
  );
};

export default Footer;