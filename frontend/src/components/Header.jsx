import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';
import { Avatar, AvatarImage, AvatarFallback } from './ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import SearchModal from './SearchModal';
import LoginModal from './LoginModal';
import { MessageSquare, Menu, X, Home, LogIn, User, LogOut, LayoutDashboard, Search, Crown, PenLine, Shield } from 'lucide-react';

const Header = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const { user, login: _login, logout, isAuthenticated, checkAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Keyboard shortcut for search (Cmd/Ctrl + K)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: 'Articles', href: '#posts' },
    { label: 'Polls', href: '/polls', isRoute: true },
    { label: 'Pricing', href: '/pricing', isRoute: true },
    { label: 'About', href: '#about' },
    { label: 'Contact', href: '#contact' }
  ];

  const scrollToSection = (href) => {
    if (href.startsWith('/')) {
      navigate(href);
      // Scroll to top when navigating to a new page
      window.scrollTo({ top: 0, behavior: 'instant' });
      setIsMobileMenuOpen(false);
      return;
    }
    
    if (location.pathname !== '/') {
      navigate('/');
      // Wait for navigation then scroll
      setTimeout(() => {
        if (href === '#') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {
      if (href === '#') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
      }
    }
    setIsMobileMenuOpen(false);
  };

  const goToHome = () => {
    navigate('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
            onClick={goToHome}
            className="flex items-center gap-2 transition-all duration-200 group"
          >
            <div className="w-10 h-10 bg-gray-900 group-hover:bg-[#B8860B] rounded-lg flex items-center justify-center transition-colors duration-200">
              <MessageSquare className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-gray-900 group-hover:text-[#B8860B] font-serif transition-colors duration-200">Irked</span>
          </button>

          {/* Desktop Navigation - Right aligned */}
          <div className="hidden md:flex items-center gap-4 ml-auto">
            {/* Search Icon Button */}
            <button
              onClick={() => setIsSearchOpen(true)}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              data-testid="search-button"
              title="Search (⌘K)"
            >
              <Search className="w-5 h-5" />
            </button>

            <nav className="flex items-center gap-1">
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
            
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                {/* Quick Rant Button */}
                <Button
                  onClick={() => navigate('/rant')}
                  className="bg-gray-600 hover:bg-gray-900 text-white font-sans"
                  data-testid="quick-rant-button"
                >
                  <PenLine className="w-4 h-4 mr-2" />
                  Rant
                </Button>
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-gray-100 transition-colors" data-testid="user-menu-trigger">
                      <Avatar className="w-8 h-8 border border-gray-200">
                        <AvatarImage src={user?.picture} alt={user?.name} />
                        <AvatarFallback className="text-sm font-sans">
                          {user?.name?.charAt(0) || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium text-gray-700 font-sans hidden lg:block">
                        {user?.name?.split(' ')[0]}
                      </span>
                    </button>
                  </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onClick={() => navigate('/dashboard')} className="cursor-pointer font-sans">
                    <LayoutDashboard className="w-4 h-4 mr-2" />
                    Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/profile')} className="cursor-pointer font-sans">
                    <User className="w-4 h-4 mr-2" />
                    Profile
                  </DropdownMenuItem>
                  {/* Members link only for premium non-admins */}
                  {(user?.membership_tier === 'supporter' || user?.membership_tier === 'premium') && user?.role !== 'admin' && (
                    <DropdownMenuItem onClick={() => navigate('/members')} className="cursor-pointer font-sans">
                      <Crown className="w-4 h-4 mr-2 text-amber-500" />
                      Members
                    </DropdownMenuItem>
                  )}
                  {user?.role === 'admin' && (
                    <DropdownMenuItem onClick={() => navigate('/admin')} className="cursor-pointer font-sans">
                      <Shield className="w-4 h-4 mr-2 text-red-500" />
                      Admin panel
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="cursor-pointer text-red-600 font-sans">
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : (
              <Button
                onClick={() => setIsLoginOpen(true)}
                className="bg-gray-600 hover:bg-gray-900 text-white transition-all duration-300 font-sans"
                data-testid="login-button"
              >
                <LogIn className="w-4 h-4 mr-2" />
                Sign in
              </Button>
            )}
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

        {/* Search Modal */}
        <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />

        {/* Login Modal */}
        <LoginModal 
          isOpen={isLoginOpen} 
          onClose={() => setIsLoginOpen(false)} 
          onSuccess={async () => {
            await checkAuth();
            navigate('/dashboard');
          }}
        />

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden mt-4 pb-4 border-t border-gray-200 pt-4">
            <nav className="flex flex-col gap-4">
              {/* Mobile Search Button */}
              <button
                onClick={() => { setIsSearchOpen(true); setIsMobileMenuOpen(false); }}
                className="text-left text-gray-700 font-medium transition-all duration-200 py-2 px-3 rounded-lg flex items-center gap-2 font-sans hover:bg-[#B8860B] hover:text-white"
              >
                <Search className="w-5 h-5" />
                <span>Search</span>
              </button>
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
              
              {isAuthenticated ? (
                <>
                  <button
                    onClick={() => { navigate('/dashboard'); setIsMobileMenuOpen(false); }}
                    className="text-left text-gray-700 font-medium transition-all duration-200 py-2 px-3 rounded-lg flex items-center gap-2 font-sans hover:bg-[#B8860B] hover:text-white"
                  >
                    <LayoutDashboard className="w-5 h-5" />
                    <span>Dashboard</span>
                  </button>
                  <Button
                    onClick={logout}
                    variant="outline"
                    className="w-full mt-2 font-sans border-red-300 text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign out
                  </Button>
                </>
              ) : (
                <Button
                  onClick={() => setIsLoginOpen(true)}
                  className="bg-gray-600 hover:bg-gray-900 text-white w-full mt-2 font-sans transition-all duration-300"
                >
                  <LogIn className="w-4 h-4 mr-2" />
                  Sign in
                </Button>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;