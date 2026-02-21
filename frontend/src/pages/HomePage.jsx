import React from 'react';
import Header from '../components/Header';
import HeroSection from '../components/HeroSection';
import CategoriesSection from '../components/CategoriesSection';
import AuthorSection from '../components/AuthorSection';
import ContributeSection from '../components/ContributeSection';
import ContactSection from '../components/ContactSection';
import Footer from '../components/Footer';
import CookieBanner from '../components/CookieBanner';
import { mockData } from '../mock';

const HomePage = () => {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <div className="pt-20">
        <HeroSection data={mockData.hero} />
        <CategoriesSection categories={mockData.categories} />
        <AuthorSection author={mockData.author} />
        <ContributeSection />
        <ContactSection contact={mockData.contact} />
      </div>
      <Footer />
      <CookieBanner />
    </div>
  );
};

export default HomePage;