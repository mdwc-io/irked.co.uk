import React from 'react';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Crown, Twitter, Linkedin, Globe } from 'lucide-react';

/**
 * Individual member card in the directory
 */
const MemberCard = ({ member, isAdmin }) => {
  const getTierStyle = (tier) => {
    return tier === 'premium' 
      ? 'bg-amber-100 text-amber-700' 
      : 'bg-blue-100 text-blue-700';
  };

  return (
    <Card className="border-2 hover:border-amber-200 transition-colors" data-testid={`member-${member.user_id}`}>
      <CardContent className="pt-6">
        <div className="flex items-start gap-4">
          <img
            src={member.picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}`}
            alt={member.name}
            className="w-14 h-14 rounded-full object-cover border-2 border-gray-200"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-bold text-gray-900 font-sans truncate">{member.name}</h3>
              {!member.show_in_directory && isAdmin && (
                <Badge className="bg-gray-100 text-gray-600 text-xs font-sans">Hidden</Badge>
              )}
            </div>
            <Badge className={`text-xs font-sans ${getTierStyle(member.membership_tier)}`}>
              <Crown className="w-3 h-3 mr-1" />
              {member.membership_tier === 'premium' ? 'Premium' : 'Supporter'}
            </Badge>
          </div>
        </div>
        
        {member.directory_bio && (
          <p className="text-gray-600 text-sm font-serif mt-3 line-clamp-2">
            {member.directory_bio}
          </p>
        )}
        
        {member.interests && member.interests.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {member.interests.slice(0, 4).map((interest) => (
              <span 
                key={interest} 
                className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full font-sans"
              >
                {interest}
              </span>
            ))}
            {member.interests.length > 4 && (
              <span className="px-2 py-0.5 text-gray-400 text-xs font-sans">
                +{member.interests.length - 4} more
              </span>
            )}
          </div>
        )}

        {member.social_links && Object.keys(member.social_links).length > 0 && (
          <div className="flex gap-2 mt-3 pt-3 border-t">
            {member.social_links.twitter && (
              <a 
                href={`https://twitter.com/${member.social_links.twitter}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-blue-500 transition-colors"
              >
                <Twitter className="w-4 h-4" />
              </a>
            )}
            {member.social_links.linkedin && (
              <a 
                href={member.social_links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-blue-700 transition-colors"
              >
                <Linkedin className="w-4 h-4" />
              </a>
            )}
            {member.social_links.website && (
              <a 
                href={member.social_links.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-green-600 transition-colors"
              >
                <Globe className="w-4 h-4" />
              </a>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default MemberCard;
