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
  Settings
} from "lucide-react";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Submit Idea", href: "/submit-idea", icon: Lightbulb },
  { name: "My Ideas", href: "/my-ideas", icon: FileText },
  { name: "Project Board", href: "/project-board", icon: Columns3 },
  { name: "Task Manager", href: "/task-manager", icon: CheckSquare },
  { name: "Communication", href: "/communication", icon: MessageCircle },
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

export function Sidebar() {
  const { user } = useAuth();
  const [location] = useLocation();

  if (!user) return null;

  return (
    <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-gray-900 text-white">
      <div className="flex items-center justify-center h-16 border-b border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">C</span>
          </div>
          <div>
            <h1 className="text-xl font-bold">CRTV</h1>
            <p className="text-xs text-gray-400">
              {roleLabels[user.role as keyof typeof roleLabels] || "User"}
            </p>
          </div>
        </div>
      </div>
      
      <nav className="flex-1 px-4 py-6 space-y-2">
        {navigation.map((item) => {
          const isActive = location === item.href;
          const Icon = item.icon;
          
          return (
            <Link key={item.name} href={item.href}>
              <a
                className={cn(
                  "flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors",
                  isActive
                    ? "bg-gray-800 text-white"
                    : "text-gray-300 hover:bg-gray-800 hover:text-white"
                )}
              >
                <Icon className="h-5 w-5" />
                <span>{item.name}</span>
              </a>
            </Link>
          );
        })}
      </nav>
      
      <div className="p-4 border-t border-gray-700">
        <Link href="/settings">
          <a className="flex items-center space-x-3 px-3 py-2 rounded-lg text-gray-300 hover:bg-gray-800 hover:text-white">
            <Settings className="h-5 w-5" />
            <span>Settings</span>
          </a>
        </Link>
      </div>
    </aside>
  );
}
