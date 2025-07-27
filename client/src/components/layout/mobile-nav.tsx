import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Lightbulb, 
  FileText, 
  Columns3, 
  CheckSquare,
  MessageCircle,
  Menu,
  X
} from "lucide-react";
import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

const mobileNavigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Ideas", href: "/submit-idea", icon: Lightbulb },
  { name: "Projects", href: "/project-board", icon: Columns3 },
  { name: "Tasks", href: "/task-manager", icon: CheckSquare },
];

const roleColors = {
  source: "bg-blue-600",
  director: "bg-purple-600",
  project_manager: "bg-green-600",
  producer: "bg-orange-600",
};

const roleLabels = {
  source: "Source",
  director: "Director",
  project_manager: "Project Manager",
  producer: "Producer",
};

export function MobileNav() {
  const { user } = useAuth();
  const [location] = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  if (!user) return null;

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white border-b border-gray-200">
        <div className="flex items-center justify-between px-4 h-16">
          <div className="flex items-center space-x-3">
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm" className="p-2">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[280px] sm:w-[320px] p-0">
                <SheetHeader className="px-6 py-4 border-b border-gray-200">
                  <SheetTitle className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                      <span className="text-white font-bold text-sm">C</span>
                    </div>
                    <div className="text-left">
                      <h1 className="text-xl font-bold">CRTV</h1>
                      <p className="text-xs text-gray-500">
                        {roleLabels[user.role as keyof typeof roleLabels] || "User"}
                      </p>
                    </div>
                  </SheetTitle>
                </SheetHeader>
                
                <nav className="px-4 py-6 space-y-2">
                  <Link href="/dashboard">
                    <a
                      onClick={() => setIsOpen(false)}
                      className={cn(
                        "flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors",
                        location === "/dashboard"
                          ? "bg-gray-100 text-gray-900"
                          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                      )}
                    >
                      <LayoutDashboard className="h-5 w-5" />
                      <span>Dashboard</span>
                    </a>
                  </Link>
                  
                  <Link href="/submit-idea">
                    <a
                      onClick={() => setIsOpen(false)}
                      className={cn(
                        "flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors",
                        location === "/submit-idea"
                          ? "bg-gray-100 text-gray-900"
                          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                      )}
                    >
                      <Lightbulb className="h-5 w-5" />
                      <span>Submit Idea</span>
                    </a>
                  </Link>
                  
                  <Link href="/my-ideas">
                    <a
                      onClick={() => setIsOpen(false)}
                      className={cn(
                        "flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors",
                        location === "/my-ideas"
                          ? "bg-gray-100 text-gray-900"
                          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                      )}
                    >
                      <FileText className="h-5 w-5" />
                      <span>My Ideas</span>
                    </a>
                  </Link>
                  
                  <Link href="/project-board">
                    <a
                      onClick={() => setIsOpen(false)}
                      className={cn(
                        "flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors",
                        location === "/project-board"
                          ? "bg-gray-100 text-gray-900"
                          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                      )}
                    >
                      <Columns3 className="h-5 w-5" />
                      <span>Project Board</span>
                    </a>
                  </Link>
                  
                  <Link href="/task-manager">
                    <a
                      onClick={() => setIsOpen(false)}
                      className={cn(
                        "flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors",
                        location === "/task-manager"
                          ? "bg-gray-100 text-gray-900"
                          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                      )}
                    >
                      <CheckSquare className="h-5 w-5" />
                      <span>Task Manager</span>
                    </a>
                  </Link>
                  
                  <Link href="/communication">
                    <a
                      onClick={() => setIsOpen(false)}
                      className={cn(
                        "flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors",
                        location === "/communication"
                          ? "bg-gray-100 text-gray-900"
                          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                      )}
                    >
                      <MessageCircle className="h-5 w-5" />
                      <span>Communication</span>
                    </a>
                  </Link>
                </nav>
                
                <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
                  <a href="/api/logout" className="flex items-center justify-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                    Logout
                  </a>
                </div>
              </SheetContent>
            </Sheet>
            
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 bg-primary rounded flex items-center justify-center">
                <span className="text-white font-bold text-xs">C</span>
              </div>
              <span className="font-semibold text-gray-900">CRTV</span>
            </div>
          </div>
          
          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
            <span className="text-white font-medium text-sm">
              {user.firstName?.[0] || user.email?.[0] || "U"}
            </span>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200">
        <nav className="grid grid-cols-4 h-16">
          {mobileNavigation.map((item) => {
            const isActive = location === item.href;
            const Icon = item.icon;
            
            return (
              <Link key={item.name} href={item.href}>
                <a
                  className={cn(
                    "flex flex-col items-center justify-center h-full transition-colors",
                    isActive
                      ? "text-primary bg-primary/5"
                      : "text-gray-500 hover:text-gray-900"
                  )}
                >
                  <Icon className={cn("h-5 w-5", isActive && "scale-110")} />
                  <span className="text-xs mt-1">{item.name}</span>
                </a>
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}