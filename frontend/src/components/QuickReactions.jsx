import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { useAuth } from '../context/AuthContext';
import { reactionsApi } from '../services/api';
import { Loader2 } from 'lucide-react';

const REACTIONS = [
  { type: 'frustrated', emoji: '😤', label: 'Frustrated' },
  { type: 'fire', emoji: '🔥', label: 'Fire' },
  { type: 'target', emoji: '🎯', label: 'On point' },
];

const QuickReactions = ({ postId }) => {
  const { isAuthenticated, login } = useAuth();
  const [reactions, setReactions] = useState({ frustrated: 0, fire: 0, target: 0 });
  const [myReactions, setMyReactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(null);

  useEffect(() => {
    const fetchReactions = async () => {
      try {
        const data = await reactionsApi.get(postId);
        setReactions(data);
        
        if (isAuthenticated) {
          const mine = await reactionsApi.getMine(postId);
          setMyReactions(mine);
        }
      } catch (err) {
        // Error: Failed to fetch reactions: - handled silently
      } finally {
        setLoading(false);
      }
    };
    fetchReactions();
  }, [postId, isAuthenticated]);

  const handleReaction = async (type) => {
    if (!isAuthenticated) {
      login();
      return;
    }

    setToggling(type);
    try {
      const result = await reactionsApi.toggle(postId, type);
      setReactions(result.reactions);
      
      if (result.added) {
        setMyReactions([...myReactions, type]);
      } else {
        setMyReactions(myReactions.filter(r => r !== type));
      }
    } catch (err) {
      // Error: Failed to toggle reaction: - handled silently
    } finally {
      setToggling(null);
    }
  };

  if (loading) {
    return (
      <div className="flex gap-2">
        {REACTIONS.map(r => (
          <div key={r.type} className="w-16 h-10 bg-gray-100 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex gap-2" data-testid="quick-reactions">
      {REACTIONS.map((reaction) => {
        const isActive = myReactions.includes(reaction.type);
        const count = reactions[reaction.type] || 0;
        
        return (
          <Button
            key={reaction.type}
            variant="outline"
            size="sm"
            onClick={() => handleReaction(reaction.type)}
            disabled={toggling === reaction.type}
            className={`flex items-center gap-1.5 px-3 py-2 font-sans transition-all ${
              isActive 
                ? 'bg-[#B8860B]/10 border-[#B8860B] text-[#B8860B]' 
                : 'hover:bg-gray-50'
            }`}
            data-testid={`reaction-${reaction.type}`}
          >
            {toggling === reaction.type ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <span className="text-base">{reaction.emoji}</span>
            )}
            <span className="text-sm">{count}</span>
          </Button>
        );
      })}
    </div>
  );
};

export default QuickReactions;
