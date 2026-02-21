import React from 'react';
import { Avatar, AvatarImage, AvatarFallback } from './ui/avatar';
import { Badge } from './ui/badge';
import { Card } from './ui/card';

// Static author data (can be replaced with API call later)
const authorData = {
  name: "Alex Thompson",
  role: "Founder & Chief Ranter",
  image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face",
  bio: "Started this blog after getting tired of keeping thoughts bottled up. Believes in honest conversation and isn't afraid to say what everyone else is thinking.",
  expertise: ["Social commentary", "Daily observations", "Contrarian takes", "Personal stories"],
  stats: [
    { label: "posts", value: 127 },
    { label: "comments", value: "2.4k" },
    { label: "coffees", value: 892 },
    { label: "rants", value: 73 }
  ]
};

const AuthorSection = () => {
  const author = authorData;
  
  return (
    <section id="about" className="py-20 px-6 bg-gray-50">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4 font-sans">
            The voice behind the rants
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto font-serif">
            Meet the person who decided the world needed more honest opinions and fewer sugar-coated thoughts.
          </p>
        </div>

        <Card className="border-2 p-8 md:p-12">
          <div className="flex flex-col md:flex-row gap-8 items-center md:items-start">
            <Avatar className="w-32 h-32 md:w-40 md:h-40 border-4 border-gray-200">
              <AvatarImage src={author.image} alt={author.name} />
              <AvatarFallback className="text-2xl font-bold font-sans">AT</AvatarFallback>
            </Avatar>

            <div className="flex-1 text-center md:text-left">
              <h3 className="text-3xl font-bold text-gray-900 mb-2 font-sans">{author.name}</h3>
              <p className="text-lg text-gray-600 mb-4 font-sans">{author.role}</p>
              
              <div className="flex flex-wrap gap-2 justify-center md:justify-start mb-6">
                {author.expertise.map((skill, idx) => (
                  <Badge key={idx} variant="outline" className="border-gray-300 text-gray-700 font-sans">
                    {skill}
                  </Badge>
                ))}
              </div>

              <p className="text-gray-700 leading-relaxed mb-8 font-serif">
                {author.bio}
              </p>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {author.stats.map((stat, idx) => (
                  <div
                    key={idx}
                    className="bg-white p-4 rounded-lg border-2 hover:border-[#B8860B] transition-colors duration-300 group"
                  >
                    <div className="text-3xl font-bold text-gray-900 group-hover:text-[#B8860B] transition-colors duration-300 mb-1">{stat.value}</div>
                    <div className="text-sm text-gray-600">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
};

export default AuthorSection;