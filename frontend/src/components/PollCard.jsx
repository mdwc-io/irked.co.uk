import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { pollsApi } from '../services/api';
import { BarChart3, CheckCircle, Clock, Users, Loader2 } from 'lucide-react';

const PollCard = ({ poll: initialPoll, embedded = false }) => {
  const { isAuthenticated, login } = useAuth();
  const [poll, setPoll] = useState(initialPoll);
  const [selectedOptions, setSelectedOptions] = useState([]);
  const [voting, setVoting] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);

  useEffect(() => {
    if (initialPoll) {
      setPoll(initialPoll);
      setHasVoted(initialPoll.user_voted || false);
    }
  }, [initialPoll]);

  const handleOptionSelect = (optionId) => {
    if (hasVoted || !poll.is_active) return;

    if (poll.poll_type === 'single') {
      setSelectedOptions([optionId]);
    } else {
      setSelectedOptions(prev => 
        prev.includes(optionId) 
          ? prev.filter(id => id !== optionId)
          : [...prev, optionId]
      );
    }
  };

  const handleVote = async () => {
    if (!isAuthenticated) {
      login();
      return;
    }

    if (selectedOptions.length === 0) return;

    setVoting(true);
    try {
      const updatedPoll = await pollsApi.vote(poll.poll_id, selectedOptions);
      setPoll(updatedPoll);
      setHasVoted(true);
    } catch (err) {
      // Error: Vote failed: - handled silently
    } finally {
      setVoting(false);
    }
  };

  if (!poll) return null;

  const isActive = poll.is_active && (!poll.ends_at || new Date(poll.ends_at) > new Date());

  return (
    <Card className={`border-2 ${embedded ? '' : 'hover:border-[#B8860B] transition-colors'}`} data-testid="poll-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <Badge className={`${isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'} font-sans`}>
            {isActive ? (
              <><Clock className="w-3 h-3 mr-1" /> Active</>
            ) : (
              'Closed'
            )}
          </Badge>
          <Badge variant="outline" className="font-sans">
            {poll.poll_type === 'single' ? 'Single choice' : 'Multiple choice'}
          </Badge>
        </div>
        <CardTitle className="text-lg font-bold text-gray-900 font-sans mt-2">
          {poll.title}
        </CardTitle>
        {poll.description && (
          <CardDescription className="font-serif">{poll.description}</CardDescription>
        )}
      </CardHeader>
      
      <CardContent>
        <div className="space-y-3">
          {poll.options.map((option) => {
            const isSelected = selectedOptions.includes(option.option_id);
            const isUserChoice = poll.user_options?.includes(option.option_id);
            const showResults = hasVoted || !isActive;
            
            return (
              <div key={option.option_id}>
                <button
                  onClick={() => handleOptionSelect(option.option_id)}
                  disabled={hasVoted || !isActive}
                  className={`w-full text-left p-3 rounded-lg border-2 transition-all ${
                    isSelected 
                      ? 'border-[#B8860B] bg-[#B8860B]/5' 
                      : isUserChoice
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-200 hover:border-gray-300'
                  } ${(hasVoted || !isActive) ? 'cursor-default' : 'cursor-pointer'}`}
                  data-testid={`poll-option-${option.option_id}`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`font-sans ${isUserChoice ? 'font-medium text-green-700' : 'text-gray-800'}`}>
                      {option.text}
                      {isUserChoice && <CheckCircle className="w-4 h-4 inline ml-2" />}
                    </span>
                    {showResults && (
                      <span className="text-sm font-medium text-gray-600 font-sans">
                        {option.percentage}%
                      </span>
                    )}
                  </div>
                  {showResults && (
                    <Progress value={option.percentage} className="h-2" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
        
        {/* Vote Button */}
        {isActive && !hasVoted && (
          <Button
            onClick={handleVote}
            disabled={selectedOptions.length === 0 || voting}
            className="w-full mt-4 bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
            data-testid="poll-vote-button"
          >
            {voting ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Voting...</>
            ) : !isAuthenticated ? (
              'Sign in to vote'
            ) : (
              'Submit vote'
            )}
          </Button>
        )}
        
        {/* Total Votes */}
        <div className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-500">
          <Users className="w-4 h-4" />
          <span className="font-sans">{poll.total_votes} {poll.total_votes === 1 ? 'vote' : 'votes'}</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default PollCard;
