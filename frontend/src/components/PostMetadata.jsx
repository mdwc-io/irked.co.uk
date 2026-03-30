import React from 'react';
import { Badge } from './ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from './ui/avatar';
import { Calendar, Clock } from 'lucide-react';

/**
 * Displays post category badge with appropriate colors
 */
export const CategoryBadge = ({ category }) => {
  const colors = {
    'Rants & vents': 'bg-red-100 text-red-800 border-red-200',
    'Life observations': 'bg-blue-100 text-blue-800 border-blue-200',
    'Unpopular opinions': 'bg-purple-100 text-purple-800 border-purple-200',
    'Personal stories': 'bg-green-100 text-green-800 border-green-200'
  };
  
  return (
    <Badge 
      variant="outline" 
      className={`${colors[category] || 'bg-gray-100 text-gray-800 border-gray-200'} font-sans`}
    >
      {category}
    </Badge>
  );
};

/**
 * Formats a date string to UK locale
 */
export const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-GB', { 
    day: 'numeric', 
    month: 'long', 
    year: 'numeric' 
  });
};

/**
 * Displays author info with avatar, name, and date
 */
export const AuthorInfo = ({ author, date, readingTime }) => {
  return (
    <div className="flex items-center gap-4 mb-6">
      <Avatar className="w-12 h-12">
        <AvatarImage src={author?.picture} alt={author?.name} />
        <AvatarFallback className="bg-[#B8860B] text-white font-sans">
          {author?.name?.charAt(0) || 'A'}
        </AvatarFallback>
      </Avatar>
      <div>
        <p className="font-medium text-gray-900 font-sans">{author?.name || 'Anonymous'}</p>
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <span className="flex items-center gap-1 font-sans">
            <Calendar className="w-4 h-4" />
            {formatDate(date)}
          </span>
          {readingTime && (
            <span className="flex items-center gap-1 font-sans">
              <Clock className="w-4 h-4" />
              {readingTime} min read
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Post tags display
 */
export const PostTags = ({ tags }) => {
  if (!tags || tags.length === 0) return null;
  
  return (
    <div className="flex flex-wrap gap-2 mb-8" data-testid="post-tags">
      {tags.map((tag) => (
        <Badge key={tag} variant="outline" className="font-sans">
          {tag}
        </Badge>
      ))}
    </div>
  );
};

export default {
  CategoryBadge,
  AuthorInfo,
  PostTags,
  formatDate
};
