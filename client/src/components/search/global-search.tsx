import React, { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { 
  Search, 
  FolderOpen, 
  CheckSquare, 
  Lightbulb, 
  User,
  Filter,
  Calendar,
  Target
} from 'lucide-react';

interface SearchResult {
  id: string;
  type: 'project' | 'task' | 'idea' | 'user';
  title: string;
  description: string;
  relevanceScore: number;
  metadata: Record<string, any>;
  url: string;
}

interface SearchResponse {
  results: SearchResult[];
  total: number;
  hasMore: boolean;
  aggregations: {
    byType: Record<string, number>;
    byStatus: Record<string, number>;
  };
}

const getResultIcon = (type: string) => {
  switch (type) {
    case 'project': return <FolderOpen className="h-4 w-4" />;
    case 'task': return <CheckSquare className="h-4 w-4" />;
    case 'idea': return <Lightbulb className="h-4 w-4" />;
    case 'user': return <User className="h-4 w-4" />;
    default: return <Search className="h-4 w-4" />;
  }
};

const getTypeColor = (type: string) => {
  switch (type) {
    case 'project': return 'bg-blue-100 text-blue-800';
    case 'task': return 'bg-green-100 text-green-800';
    case 'idea': return 'bg-yellow-100 text-yellow-800';
    case 'user': return 'bg-purple-100 text-purple-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};

export function GlobalSearch() {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Keyboard shortcut to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Search results query
  const { data: searchResults, isLoading } = useQuery<SearchResponse>({
    queryKey: ['/api/search', debouncedQuery],
    queryFn: () => apiRequest('GET', `/api/search?q=${encodeURIComponent(debouncedQuery)}`).then(res => res.json()),
    enabled: debouncedQuery.length >= 2,
  });

  const handleResultClick = (result: SearchResult) => {
    setIsOpen(false);
    setQuery('');
    // Navigate to result URL
    window.location.href = result.url;
  };

  return (
    <div className="relative">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={isOpen}
            className="w-full max-w-sm justify-start text-sm font-normal"
          >
            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            <span className="text-muted-foreground">Search everything...</span>
            <kbd className="pointer-events-none ml-auto inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
              <span className="text-xs">⌘</span>K
            </kbd>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[400px] p-0" align="start">
          <Command>
            <div className="flex items-center border-b px-3">
              <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects, tasks, ideas, users..."
                className="flex h-10 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
            <CommandList className="max-h-[300px]">
              {isLoading && query.length >= 2 && (
                <div className="py-6 text-center text-sm">Searching...</div>
              )}
              
              {!isLoading && debouncedQuery.length >= 2 && (!searchResults?.results.length) && (
                <CommandEmpty>No results found for "{debouncedQuery}"</CommandEmpty>
              )}

              {searchResults?.results && searchResults.results.length > 0 && (
                <>
                  {/* Group results by type */}
                  {Object.entries(searchResults.aggregations.byType).map(([type, count]) => {
                    const typeResults = searchResults.results.filter(r => r.type === type);
                    if (typeResults.length === 0) return null;

                    return (
                      <CommandGroup key={type} heading={`${type.charAt(0).toUpperCase() + type.slice(1)}s (${count})`}>
                        {typeResults.slice(0, 5).map((result) => (
                          <CommandItem
                            key={result.id}
                            onSelect={() => handleResultClick(result)}
                            className="cursor-pointer"
                          >
                            <div className="flex items-center space-x-2 w-full">
                              {getResultIcon(result.type)}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center space-x-2">
                                  <span className="font-medium truncate">{result.title}</span>
                                  <Badge variant="secondary" className={getTypeColor(result.type)}>
                                    {result.type}
                                  </Badge>
                                </div>
                                <div className="text-xs text-muted-foreground truncate">
                                  {result.description}
                                </div>
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {Math.round(result.relevanceScore * 100)}%
                              </div>
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    );
                  })}

                  {searchResults.total > 10 && (
                    <div className="p-2 text-center text-xs text-muted-foreground border-t">
                      Showing top 10 of {searchResults.total} results
                    </div>
                  )}
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export default GlobalSearch;