import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { MessageSquare, Menu, X, Home } from 'lucide-react';

const Header = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: 'Posts', href: '#posts' },
    { label: 'About', href: '#about' },
    { label: 'Contact', href: '#contact' }
  ];

  const scrollToSection = (href) => {
    if (href === '#') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
    }
    setIsMobileMenuOpen(false);
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled ? 'bg-white shadow-md' : 'bg-white/80 backdrop-blur-sm'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <button
            onClick={() => scrollToSection('#')}
            className="flex items-center gap-2 transition-all duration-200 group"
          >
            <div className="w-10 h-10 bg-gray-900 group-hover:bg-[#B8860B] rounded-lg flex items-center justify-center transition-colors duration-200">
              <MessageSquare className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-gray-900 group-hover:text-[#B8860B] font-serif transition-colors duration-200">Irked</span>
          </button>

          {/* Desktop Navigation - Right aligned */}
          <div className="hidden md:flex items-center gap-8 ml-auto">
            <nav className="flex items-center gap-8">
              {navLinks.map((link) => (
                <button
                  key={link.label}
                  onClick={() => scrollToSection(link.href)}
                  className="text-gray-700 font-medium transition-all duration-200 font-sans px-3 py-1.5 rounded-md hover:bg-[#B8860B] hover:text-white"
                >
                  {link.label}
                </button>
              ))}
            </nav>
            
            <Button
              onClick={() => scrollToSection('#contact')}
              className="bg-gray-600 hover:bg-gray-900 text-white transition-all duration-300 font-sans"
            >
              Get in touch
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            {isMobileMenuOpen ? (
              <X className="w-6 h-6 text-gray-900" />
            ) : (
              <Menu className="w-6 h-6 text-gray-900" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden mt-4 pb-4 border-t border-gray-200 pt-4">
            <nav className="flex flex-col gap-4">
              <button
                onClick={() => scrollToSection('#')}
                className="text-left text-gray-700 font-medium transition-all duration-200 py-2 px-3 rounded-lg flex items-center gap-2 font-sans hover:bg-[#B8860B] hover:text-white"
              >
                <Home className="w-5 h-5" />
                <span>Home</span>
              </button>
              {navLinks.map((link) => (
                <button
                  key={link.label}
                  onClick={() => scrollToSection(link.href)}
                  className="text-left text-gray-700 font-medium transition-all duration-200 py-2 px-3 rounded-lg font-sans hover:bg-[#B8860B] hover:text-white"
                >
                  {link.label}
                </button>
              ))}
              <Button
                onClick={() => scrollToSection('#contact')}
                className="bg-gray-600 hover:bg-gray-900 text-white w-full mt-2 font-sans transition-all duration-300"
              >
                Get in touch
              </Button>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;