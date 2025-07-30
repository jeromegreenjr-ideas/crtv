import { SearchBar } from '@/components/ui/search-bar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { NotificationCenter } from '@/components/notifications/notification-center';
import { useAuth } from '@/hooks/useAuth';
import { Link } from 'wouter';
import { 
  Zap, 
  Settings, 
  User,
  LogOut 
} from 'lucide-react';

export function AppHeader() {
  const { user, logout, isLoggingOut } = useAuth();



  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo and Navigation */}
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">CR</span>
              </div>
              <span className="font-semibold text-gray-900">CRTV Studio</span>
            </Link>
            
            <nav className="hidden md:flex items-center gap-6">
              <Link 
                href="/dashboard" 
                className="text-gray-600 hover:text-gray-900 text-sm font-medium transition-colors"
              >
                Dashboard
              </Link>
              <Link 
                href="/projects" 
                className="text-gray-600 hover:text-gray-900 text-sm font-medium transition-colors"
              >
                Projects
              </Link>
              <Link 
                href="/projects/optimized" 
                className="text-gray-600 hover:text-gray-900 text-sm font-medium transition-colors flex items-center gap-1"
              >
                Optimized Board
                <Badge variant="secondary" className="text-xs">
                  <Zap className="w-3 h-3 mr-1" />
                  Fast
                </Badge>
              </Link>
            </nav>
          </div>

          {/* Search and User Actions */}
          <div className="flex items-center gap-4">
            <div className="hidden md:block">
              <SearchBar />
            </div>
            
            {user && (
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="text-xs">
                  {user.role}
                </Badge>
                
                <div className="flex items-center gap-1">
                  <NotificationCenter />
                  
                  <Button variant="ghost" size="sm">
                    <Settings className="w-4 h-4" />
                  </Button>
                  
                  <Button variant="ghost" size="sm">
                    <User className="w-4 h-4" />
                  </Button>
                  
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={logout}
                    disabled={isLoggingOut}
                  >
                    <LogOut className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}