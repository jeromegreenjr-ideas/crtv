import { useState, useEffect, useRef } from 'react';
import { Search, X, Clock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useLocation } from 'wouter';

interface SearchResult {
  id: string;
  type: 'project' | 'task' | 'idea' | 'user';
  title: string;
  description?: string;
  url: string;
  relevance: number;
}

interface SearchBarProps {
  placeholder?: string;
  onResultClick?: (result: SearchResult) => void;
}

export function SearchBar({ 
  placeholder = "Search projects, tasks, ideas...", 
  onResultClick 
}: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const [, setLocation] = useLocation();

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('recentSearches');
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
  }, []);

  // Search API call with debouncing
  const { data: searchResults, isLoading } = useQuery({
    queryKey: ['/api/search', query],
    queryFn: async () => {
      if (query.trim().length < 2) return [];
      
      const response = await apiRequest('GET', `/api/search?q=${encodeURIComponent(query)}`);
      return response.json();
    },
    enabled: query.trim().length >= 2,
    staleTime: 30000, // Cache for 30 seconds
  });

  const handleSearch = (searchQuery: string) => {
    if (searchQuery.trim()) {
      // Add to recent searches
      const updated = [searchQuery, ...recentSearches.filter(s => s !== searchQuery)].slice(0, 5);
      setRecentSearches(updated);
      localStorage.setItem('recentSearches', JSON.stringify(updated));
      
      // Perform search
      setQuery(searchQuery);
      setIsOpen(true);
    }
  };

  const handleResultClick = (result: SearchResult) => {
    setIsOpen(false);
    setQuery('');
    
    if (onResultClick) {
      onResultClick(result);
    } else {
      setLocation(result.url);
    }
  };

  const clearSearch = () => {
    setQuery('');
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div className="relative w-full max-w-md">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          className="pl-10 pr-10"
          data-search-input
        />
        {query && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearSearch}
            className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
          >
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>

      {/* Search Results Dropdown */}
      {isOpen && (
        <Card className="absolute top-full left-0 right-0 mt-1 z-50 max-h-96 overflow-auto">
          <CardContent className="p-0">
            {/* Recent Searches */}
            {!query && recentSearches.length > 0 && (
              <div className="p-4 border-b">
                <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                  <Clock className="w-4 h-4 mr-1" />
                  Recent Searches
                </h4>
                <div className="space-y-1">
                  {recentSearches.map((search, index) => (
                    <button
                      key={index}
                      onClick={() => handleSearch(search)}
                      className="block w-full text-left text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50 p-2 rounded"
                    >
                      {search}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Search Results */}
            {query && (
              <div className="p-2">
                {isLoading && (
                  <div className="p-4 text-center text-sm text-gray-500">
                    Searching...
                  </div>
                )}

                {!isLoading && searchResults && searchResults.length === 0 && (
                  <div className="p-4 text-center text-sm text-gray-500">
                    No results found for "{query}"
                  </div>
                )}

                {!isLoading && searchResults && searchResults.length > 0 && (
                  <div className="space-y-1">
                    {searchResults.map((result: SearchResult) => (
                      <button
                        key={result.id}
                        onClick={() => handleResultClick(result)}
                        className="w-full text-left p-3 hover:bg-gray-50 rounded-lg transition-colors"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="text-sm font-medium text-gray-900 truncate">
                                {result.title}
                              </h4>
                              <Badge variant="secondary" className="text-xs">
                                {result.type}
                              </Badge>
                            </div>
                            {result.description && (
                              <p className="text-xs text-gray-600 line-clamp-2">
                                {result.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Search Tips */}
            {!query && recentSearches.length === 0 && (
              <div className="p-4 text-sm text-gray-500">
                <p className="mb-2">Search tips:</p>
                <ul className="text-xs space-y-1">
                  <li>• Type at least 2 characters to search</li>
                  <li>• Search across projects, tasks, and ideas</li>
                  <li>• Use keyboard shortcut "/" to focus search</li>
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Backdrop to close search */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}