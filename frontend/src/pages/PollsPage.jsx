import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import PollCard from '../components/PollCard';
import { Button } from '../components/ui/button';
import { pollsApi } from '../services/api';
import { BarChart3, Loader2 } from 'lucide-react';

const PollsPage = () => {
  const { isAuthenticated, user } = useAuth();
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPolls = async () => {
      try {
        const data = await pollsApi.getAll(true, true);
        setPolls(data);
      } catch (err) {
        console.error('Failed to fetch polls:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPolls();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="pt-24 pb-12 px-6">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <div className="w-16 h-16 bg-[#B8860B]/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <BarChart3 className="w-8 h-8 text-[#B8860B]" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-4 font-serif">Community polls</h1>
            <p className="text-gray-600 font-serif">
              Share your opinion on the topics that matter. Your voice counts!
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 text-[#B8860B] animate-spin" />
            </div>
          ) : polls.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 font-serif">No active polls at the moment.</p>
              <p className="text-gray-400 text-sm mt-2 font-sans">Check back later!</p>
            </div>
          ) : (
            <div className="space-y-6">
              {polls.map((poll) => (
                <PollCard key={poll.poll_id} poll={poll} />
              ))}
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default PollsPage;
