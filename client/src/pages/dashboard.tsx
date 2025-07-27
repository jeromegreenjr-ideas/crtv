import { useAuth } from "@/hooks/useAuth";
import { DashboardStats } from "@/components/dashboard/dashboard-stats";
import { RecentProjects } from "@/components/dashboard/recent-projects";
import { ProjectBoard } from "@/components/project/project-board";

export function Dashboard() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <div className="container-grid responsive-padding">
      {/* Welcome Section */}
      <div className="section-spacing">
        <h1 className="text-3xl font-bold text-gray-900 mb-3 text-readable">
          Welcome back, {user.firstName || user.email}!
        </h1>
        <p className="text-gray-600 text-lg text-readable">Here's what's happening with your projects today.</p>
      </div>

      {/* Stats Cards */}
      <div className="section-spacing">
        <DashboardStats />
      </div>

      {/* Recent Projects */}
      <div className="section-spacing">
        <RecentProjects />
      </div>

      {/* Project Board Preview */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="card-comfortable border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Project Board</h2>
            <p className="text-sm text-gray-600">Preview of your project pipeline</p>
          </div>
        </div>
        <div className="custom-scrollbar">
          <ProjectBoard />
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
