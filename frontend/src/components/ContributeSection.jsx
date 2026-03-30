import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';
import { ArrowRight, PenLine } from 'lucide-react';

const ContributeSection = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <section className="py-20 px-6 bg-white">
      <div className="max-w-4xl mx-auto text-center">
        <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6 font-sans">
          Ready to rant?
        </h2>
        <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto font-serif">
          {isAuthenticated 
            ? "Got something to get off your chest? Share your thoughts with the community."
            : "Have something to vent about? Sign up and let the world know what you're thinking."}
        </p>
        <Button
          size="lg"
          className="bg-gray-600 hover:bg-gray-900 text-white px-8 py-6 text-lg transition-all duration-300 group font-sans"
          onClick={() => navigate(isAuthenticated ? '/rant' : '/pricing')}
          data-testid="ready-to-rant-button"
        >
          <PenLine className="mr-2 w-5 h-5" />
          {isAuthenticated ? 'Start ranting' : 'Join the community'}
          <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
        </Button>
      </div>
    </section>
  );
};

export default ContributeSection;