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
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  roles?: string[];
}

export function BottomNav() {
  const [location] = useLocation();
  const { user } = useAuth();

  if (!user) return null;

  // Define navigation items based on user role
  const getNavItems = (): NavItem[] => {
    const role = user.role;
    const baseItems: NavItem[] = [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
    ];

    switch (role) {
      case "stakeholder":
        return [
          ...baseItems,
          { label: "Ideas", href: "/my-ideas", icon: Lightbulb },
          { label: "Projects", href: "/projects", icon: FolderKanban },
          { label: "Reports", href: "/reports", icon: BarChart3 },
        ];

      case "director":
        return [
          ...baseItems,
          { label: "Ideas", href: "/ideas", icon: Lightbulb },
          { label: "Projects", href: "/projects", icon: FolderKanban },
          { label: "Tasks", href: "/tasks", icon: CheckSquare },
          { label: "Reports", href: "/reports", icon: TrendingUp },
        ];

      case "project_manager":
        return [
          ...baseItems,
          { label: "Ideas", href: "/ideas", icon: Lightbulb },
          { label: "Projects", href: "/projects", icon: FolderKanban },
          { label: "Tasks", href: "/task-manager", icon: CheckSquare },
          { label: "Meetings", href: "/communication", icon: MessageSquare },
        ];

      case "producer":
        return [
          ...baseItems,
          { label: "Ideas", href: "/my-ideas", icon: Lightbulb },
          { label: "Projects", href: "/projects", icon: FolderKanban },
          { label: "Tasks", href: "/task-manager", icon: CheckSquare },
          { label: "Notifications", href: "/notifications", icon: MessageSquare },
        ];

      case "hr":
        return [
          ...baseItems,
          { label: "Ideas", href: "/ideas", icon: Lightbulb },
          { label: "Checkpoints", href: "/checkpoints", icon: ClipboardList },
          { label: "Personnel", href: "/personnel", icon: Users },
          { label: "Evaluations", href: "/evaluations", icon: BarChart3 },
        ];

      default:
        return baseItems;
    }
  };

  const navItems = getNavItems();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 pb-safe lg:hidden">
      <div className="flex items-center justify-around h-16">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href || 
                          (item.href !== "/dashboard" && location.startsWith(item.href));
          
          return (
            <Link key={item.href} href={item.href}>
              <a
                className={cn(
                  "flex flex-col items-center justify-center flex-1 h-full px-2 py-2 text-xs transition-colors",
                  isActive
                    ? "text-blue-600"
                    : "text-gray-500 hover:text-gray-900"
                )}
              >
                <Icon 
                  className={cn(
                    "h-5 w-5 mb-1 transition-transform",
                    isActive && "scale-110"
                  )} 
                />
                <span className="font-medium">{item.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
                )}
              </a>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}