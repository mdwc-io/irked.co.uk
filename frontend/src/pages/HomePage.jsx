import React from 'react';
import Header from '../components/Header';
import HeroSection from '../components/HeroSection';
import CategoriesSection from '../components/CategoriesSection';
import PostsSection from '../components/PostsSection';
import AuthorSection from '../components/AuthorSection';
import ContributeSection from '../components/ContributeSection';
import ContactSection from '../components/ContactSection';
import TrendingPosts from '../components/TrendingPosts';
import RantOfTheWeek from '../components/RantOfTheWeek';
import NewsletterSignup from '../components/NewsletterSignup';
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
        
        {/* Posts Section with Sidebar */}
        <section id="posts" className="py-20 px-6 bg-gray-50">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-gray-900 mb-4 font-serif">Latest posts</h2>
              <p className="text-gray-600 font-serif">Fresh rants, observations, and thoughts from the community.</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {/* Main Posts Grid */}
              <div className="lg:col-span-3">
                <PostsSection hideSectionWrapper={true} />
              </div>
              
              {/* Sidebar */}
              <div className="space-y-6">
                <RantOfTheWeek />
                <TrendingPosts />
                <NewsletterSignup />
              </div>
            </div>
          </div>
        </section>
        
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