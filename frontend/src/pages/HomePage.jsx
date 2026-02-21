import React from 'react';
import Header from '../components/Header';
import HeroSection from '../components/HeroSection';
import CategoriesSection from '../components/CategoriesSection';
import PostsSection from '../components/PostsSection';
import AuthorSection from '../components/AuthorSection';
import ContributeSection from '../components/ContributeSection';
import ContactSection from '../components/ContactSection';
import Footer from '../components/Footer';
import CookieBanner from '../components/CookieBanner';
import { staticData } from '../services/api';

const HomePage = () => {
  return (
    <div className="min-h-screen bg-white" lang="en-GB">
      <Header />
      <div className="pt-20">
        <HeroSection data={staticData.hero} />
        <CategoriesSection categories={staticData.categories} />
        <PostsSection />
        <AuthorSection />
        <ContributeSection />
        <ContactSection contact={staticData.contact} />
      </div>
      <Footer />
      <CookieBanner />
    </div>
  );
};

export default HomePage;