import React, { useState, useEffect } from 'react';
import { Avatar, AvatarImage, AvatarFallback } from './ui/avatar';
import { Badge } from './ui/badge';
import { Card } from './ui/card';
import { settingsApi } from '../services/api';

const AuthorSection = () => {
  const [author, setAuthor] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [settingsData, statsData] = await Promise.all([
          settingsApi.get(),
          settingsApi.getDynamicStats()
        ]);
        setAuthor(settingsData.author);
        setStats({
          posts: statsData.posts || 0,
          comments: statsData.comments || 0,
          coffees: settingsData.stats?.coffees || 0,
          rants: settingsData.stats?.rants || 0
        });
      } catch (err) {
        // Error: Failed to fetch author data: - handled silently
        // Fallback data
        setAuthor({
          name: "Site Author",
          role: "Founder & Chief Ranter",
          image: "",
          bio: "Started this blog after getting tired of keeping thoughts bottled up.",
          expertise: ["Social commentary", "Daily observations", "Contrarian takes", "Personal stories"]
        });
        setStats({ posts: 0, comments: 0, coffees: 0, rants: 0 });
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <section id="about" className="py-20 px-6 bg-gray-50">
        <div className="max-w-5xl mx-auto">
          <div className="animate-pulse">
            <div className="h-12 bg-gray-200 rounded w-1/2 mx-auto mb-8"></div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
        </div>
      </section>
    );
  }

  const displayStats = [
    { label: "posts", value: stats?.posts || 0 },
    { label: "comments", value: stats?.comments || 0 },
    { label: "coffees", value: stats?.coffees || 0 },
    { label: "rants", value: stats?.rants || 0 }
  ];
  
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
              <AvatarImage src={author?.image} alt={author?.name} />
              <AvatarFallback className="text-2xl font-bold font-sans">
                {author?.name?.split(' ').map(n => n[0]).join('') || 'A'}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 text-center md:text-left">
              <h3 className="text-3xl font-bold text-gray-900 mb-2 font-sans">{author?.name}</h3>
              <p className="text-lg text-gray-600 mb-4 font-sans">{author?.role}</p>
              
              <div className="flex flex-wrap gap-2 justify-center md:justify-start mb-6">
                {author?.expertise?.map((skill, idx) => (
                  <Badge key={idx} variant="outline" className="border-gray-300 text-gray-700 font-sans">
                    {skill}
                  </Badge>
                ))}
              </div>

              <p className="text-gray-700 leading-relaxed mb-8 font-serif">
                {author?.bio}
              </p>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {displayStats.map((stat, idx) => (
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