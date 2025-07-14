import { useAuth } from "@/hooks/useAuth";
import { DashboardStats } from "@/components/dashboard/dashboard-stats";
import { RecentProjects } from "@/components/dashboard/recent-projects";
import { ProjectBoard } from "@/components/project/project-board";

export function Dashboard() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Welcome back, {user.firstName || user.email}!
        </h1>
        <p className="text-gray-600">Here's what's happening with your projects today.</p>
      </div>

      {/* Stats Cards */}
      <div className="mb-8">
        <DashboardStats />
      </div>

      {/* Recent Projects */}
      <div className="mb-8">
        <RecentProjects />
      </div>

      {/* Project Board Preview */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Project Board</h2>
            <p className="text-sm text-gray-600">Preview of your project pipeline</p>
          </div>
        </div>
        <ProjectBoard />
      </div>
    </div>
  );
}

export default Dashboard;
