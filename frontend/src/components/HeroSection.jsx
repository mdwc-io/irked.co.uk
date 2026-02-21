import React from 'react';
import { Button } from './ui/button';
import { MessageSquare } from 'lucide-react';

const HeroSection = ({ data }) => {
  return (
    <section className="relative bg-gradient-to-b from-gray-50 to-white py-20 px-6">
      <div className="max-w-5xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 mb-6 px-4 py-2 bg-gray-100 rounded-full">
          <MessageSquare className="w-5 h-5 text-gray-600" />
          <span className="text-sm text-gray-600 font-medium font-sans">Discussion Forum</span>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-bold text-gray-900 mb-6 leading-tight font-sans">
          {data.title} <span className="rainbow-text">{data.highlight}</span>
        </h1>
        
        <p className="text-xl text-gray-600 mb-10 max-w-3xl mx-auto leading-relaxed font-serif">
          {data.description}
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Button
            size="lg"
            className="bg-gray-900 hover:bg-gray-800 text-white px-8 py-6 text-lg transition-all duration-300 hover:scale-105 font-sans"
            onClick={() => document.getElementById('posts')?.scrollIntoView({ behavior: 'smooth' })}
          >
            Read Latest Posts
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="border-gray-300 text-gray-700 hover:bg-gray-50 px-8 py-6 text-lg transition-all duration-300 font-sans"
            onClick={() => document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })}
          >
            About the Blog
          </Button>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;