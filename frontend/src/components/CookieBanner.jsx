import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { X } from 'lucide-react';

const CookieBanner = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const cookieConsent = localStorage.getItem('cookieConsent');
    if (!cookieConsent) {
      setIsVisible(true);
    }
  }, []);

  const handleAcceptAll = () => {
    localStorage.setItem('cookieConsent', 'all');
    setIsVisible(false);
  };

  const handleNecessaryOnly = () => {
    localStorage.setItem('cookieConsent', 'necessary');
    setIsVisible(false);
  };

  const handleClose = () => {
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 md:p-6">
      <Card className="max-w-4xl mx-auto border-2 shadow-2xl bg-white">
        <div className="p-6 md:p-8">
          <div className="flex items-start justify-between mb-4">
            <h3 className="text-2xl font-bold text-gray-900 font-sans">Cookie settings</h3>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
          <p className="text-gray-600 mb-6 leading-relaxed font-serif">
            We use cookies to enhance your browsing experience, analyse site traffic, and provide personalised content. You can choose which cookies to accept below. For more details, please read our{' '}
            <a href="/privacy" className="text-[#B8860B] font-semibold hover:text-[#8B6914] font-sans">
              Privacy policy
            </a>
            .
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={handleAcceptAll}
              className="bg-gray-600 hover:bg-gray-900 text-white px-6 py-5 transition-all duration-300 font-sans"
            >
              Accept all
            </Button>
            <Button
              onClick={handleNecessaryOnly}
              variant="outline"
              className="border-2 border-gray-300 text-gray-700 hover:bg-gray-50 px-6 py-5 transition-all duration-300 font-sans"
            >
              Necessary only
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default CookieBanner;