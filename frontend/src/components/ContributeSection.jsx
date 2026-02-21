import React from 'react';
import { Button } from './ui/button';
import { ArrowRight } from 'lucide-react';

const ContributeSection = () => {
  return (
    <section className="py-20 px-6 bg-white">
      <div className="max-w-4xl mx-auto text-center">
        <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6 font-sans">
          Want to Contribute?
        </h2>
        <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto font-serif">
          Have something to vent about? We're always open to guest contributors who aren't afraid to speak their mind.
        </p>
        <Button
          size="lg"
          className="bg-gray-900 hover:bg-gray-800 text-white px-8 py-6 text-lg transition-all duration-300 hover:scale-105 group font-sans"
          onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
        >
          Get in touch with us
          <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
        </Button>
      </div>
    </section>
  );
};

export default ContributeSection;