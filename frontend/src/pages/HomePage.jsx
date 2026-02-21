import React, { useState } from 'react';
import HeroSection from '../components/HeroSection';
import CategoriesSection from '../components/CategoriesSection';
import AuthorSection from '../components/AuthorSection';
import ContributeSection from '../components/ContributeSection';
import ContactSection from '../components/ContactSection';
import CookieBanner from '../components/CookieBanner';
import { mockData } from '../mock';

const HomePage = () => {
  return (
    <div className="min-h-screen bg-white">
      <HeroSection data={mockData.hero} />
      <CategoriesSection categories={mockData.categories} />
      <AuthorSection author={mockData.author} />
      <ContributeSection />
      <ContactSection contact={mockData.contact} />
      <CookieBanner />
    </div>
  );
};

export default HomePage;