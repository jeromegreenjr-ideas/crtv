import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Lightbulb, 
  FolderKanban,
  CheckSquare, 
  BarChart3,
  MessageSquare,
  Users,
  TrendingUp,
  ClipboardList,
  Settings
} from "lucide-react";

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
}

const roleColors = {
  stakeholder: "bg-blue-600",
  director: "bg-purple-600",
  project_manager: "bg-green-600",
  producer: "bg-orange-600",
  hr: "bg-red-600",
};

const roleLabels = {
  stakeholder: "Stakeholder",
  director: "Director",
  project_manager: "Project Manager",
  producer: "Producer",
  hr: "HR",
};

export function Sidebar() {
  const { user } = useAuth();
  const [location] = useLocation();

  if (!user) return null;

  // Get role-specific navigation items
  const getNavigation = (): NavItem[] => {
    const role = user.role;
    const baseItems: NavItem[] = [
      { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ];

    switch (role) {
      case "stakeholder":
        return [
          ...baseItems,
          { name: "My Ideas", href: "/my-ideas", icon: Lightbulb },
          { name: "Projects", href: "/projects", icon: FolderKanban },
          { name: "Reports", href: "/reports", icon: BarChart3 },
        ];

      case "director":
        return [
          ...baseItems,
          { name: "Ideas", href: "/ideas", icon: Lightbulb },
          { name: "Projects", href: "/projects", icon: FolderKanban },
          { name: "Tasks", href: "/tasks", icon: CheckSquare },
          { name: "Reports", href: "/reports", icon: TrendingUp },
        ];

      case "project_manager":
        return [
          ...baseItems,
          { name: "Ideas", href: "/ideas", icon: Lightbulb },
          { name: "Projects", href: "/projects", icon: FolderKanban },
          { name: "Task Manager", href: "/task-manager", icon: CheckSquare },
          { name: "Communication", href: "/communication", icon: MessageSquare },
        ];

      case "producer":
        return [
          ...baseItems,
          { name: "My Ideas", href: "/my-ideas", icon: Lightbulb },
          { name: "Projects", href: "/projects", icon: FolderKanban },
          { name: "Task Manager", href: "/task-manager", icon: CheckSquare },
          { name: "Notifications", href: "/notifications", icon: MessageSquare },
        ];

      case "hr":
        return [
          ...baseItems,
          { name: "Ideas", href: "/ideas", icon: Lightbulb },
          { name: "Checkpoints", href: "/checkpoints", icon: ClipboardList },
          { name: "Personnel", href: "/personnel", icon: Users },
          { name: "Evaluations", href: "/evaluations", icon: BarChart3 },
        ];

      default:
        return baseItems;
    }
  };

  const navigation = getNavigation();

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
