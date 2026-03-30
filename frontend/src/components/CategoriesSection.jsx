import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { MessageCircle, Eye, Flame, Heart } from 'lucide-react';

const iconMap = {
  0: Flame,
  1: Eye,
  2: MessageCircle,
  3: Heart
};

const CategoriesSection = ({ categories }) => {
  const navigate = useNavigate();

  const handleCategoryClick = (categoryTitle) => {
    // Navigate to posts section with category filter
    navigate(`/?category=${encodeURIComponent(categoryTitle)}#posts`);
  };

  return (
    <section id="categories" className="py-20 px-6 bg-white">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-4xl md:text-5xl font-bold text-gray-900 text-center mb-4 font-sans">
          What we write about
        </h2>
        <p className="text-xl text-gray-600 text-center mb-16 max-w-3xl mx-auto font-serif">
          From everyday frustrations to deeper thoughts - we cover it all with honesty and authenticity.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {categories.map((category, index) => {
            const Icon = iconMap[index] || MessageCircle;
            return (
              <Card
                key={category.id}
                className="border-2 hover:border-[#B8860B] transition-all duration-300 hover:shadow-xl cursor-pointer group"
                onClick={() => handleCategoryClick(category.title)}
                data-testid={`category-${category.id}`}
              >
                <CardHeader>
                  <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-[#B8860B] transition-colors duration-300">
                    {Icon && <Icon className="w-6 h-6 text-gray-700 group-hover:text-white transition-colors duration-300" />}
                  </div>
                  <CardTitle className="text-2xl font-bold text-gray-900 font-sans">
                    {category.title}
                  </CardTitle>
                  <CardDescription className="text-base text-gray-600 leading-relaxed mt-2 font-serif">
                    {category.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {category.tags.map((tag, idx) => (
                      <Badge
                        key={idx}
                        variant="secondary"
                        className="bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors duration-200 font-sans"
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default CategoriesSection;