import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { postsApi } from '../services/api';
import { calculateReadingTime } from '../utils/helpers';
import { Search, X, Clock, Loader2 } from 'lucide-react';

const SearchModal = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
    // Reset state when modal closes
    if (!isOpen) {
      setQuery('');
      setResults([]);
      setSearched(false);
    }
  }, [isOpen]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.trim().length >= 2) {
        setLoading(true);
        setSearched(true);
        try {
          const data = await postsApi.search(query);
          setResults(data);
        } catch (err) {
          // Error: Search failed: - handled silently
          setResults([]);
        } finally {
          setLoading(false);
        }
      } else {
        setResults([]);
        setSearched(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const handleResultClick = (postId) => {
    onClose();
    navigate(`/post/${postId}`);
  };

  const getCategoryColor = (category) => {
    const colors = {
      'Rants & vents': 'bg-red-100 text-red-800',
      'Life observations': 'bg-blue-100 text-blue-800',
      'Unpopular opinions': 'bg-purple-100 text-purple-800',
      'Personal stories': 'bg-green-100 text-green-800'
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl p-0 gap-0 overflow-hidden">
        <DialogTitle className="sr-only">Search posts</DialogTitle>
        {/* Search Input */}
        <div className="flex items-center border-b px-4 py-3">
          <Search className="w-5 h-5 text-gray-400 mr-3 flex-shrink-0" />
          <Input
            ref={inputRef}
            type="text"
            placeholder="Search posts..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="border-0 focus-visible:ring-0 font-sans text-lg p-0 h-auto"
            data-testid="search-input"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 hover:bg-gray-100 rounded-full ml-2"
            >
              <X className="w-4 h-4 text-gray-400" />
            </button>
          )}
        </div>

        {/* Results Area */}
        <div className="max-h-[60vh] overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 text-gray-400 animate-spin" />
            </div>
          ) : results.length > 0 ? (
            <div className="py-2">
              {results.map((post) => (
                <button
                  key={post.post_id}
                  onClick={() => handleResultClick(post.post_id)}
                  className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex flex-col gap-1"
                  data-testid={`search-result-${post.post_id}`}
                >
                  <div className="flex items-center gap-2">
                    <Badge className={`${getCategoryColor(post.category)} text-xs font-sans`}>
                      {post.category}
                    </Badge>
                    <span className="text-xs text-gray-500 font-sans flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {calculateReadingTime(post.content)}
                    </span>
                  </div>
                  <h3 className="font-semibold text-gray-900 font-sans">{post.title}</h3>
                  <p className="text-sm text-gray-600 font-serif line-clamp-1">{post.excerpt}</p>
                </button>
              ))}
            </div>
          ) : searched ? (
            <div className="text-center py-12">
              <p className="text-gray-500 font-sans">No posts found for "{query}"</p>
              <p className="text-sm text-gray-400 font-sans mt-1">Try different keywords</p>
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500 font-sans">Start typing to search posts</p>
              <p className="text-sm text-gray-400 font-sans mt-1">Search by title, content, or category</p>
            </div>
          )}
        </div>

        {/* Keyboard hint */}
        <div className="border-t px-4 py-2 bg-gray-50 flex items-center justify-end gap-4 text-xs text-gray-500">
          <span className="font-sans">Press <kbd className="px-1.5 py-0.5 bg-white border rounded text-gray-700">ESC</kbd> to close</span>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SearchModal;
