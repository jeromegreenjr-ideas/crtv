import { useAuth } from "@/hooks/useAuth";
import { 
  StakeholderDashboard,
  DirectorDashboard,
  ProjectManagerDashboard,
  ProducerDashboard,
  HRDashboard
} from "@/components/dashboard";

export function Dashboard() {
  const { user } = useAuth();

  if (!user) return null;

  // Render role-specific dashboard
  switch (user.role) {
    case "stakeholder":
      return <StakeholderDashboard user={user} />;
    case "director":
      return <DirectorDashboard user={user} />;
    case "project_manager":
      return <ProjectManagerDashboard user={user} />;
    case "producer":
      return <ProducerDashboard user={user} />;
    case "hr":
      return <HRDashboard user={user} />;
    default:
      // Fallback generic dashboard
      return (
        <div className="container mx-auto px-4 py-6 lg:px-6 lg:py-8">
          <div className="mb-8">
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">
              Welcome back, {user.firstName || user.email}!
            </h1>
            <p className="text-gray-600 mt-2">Select a section from the navigation to get started.</p>
          </div>
        </div>
      );
  }
}

export default Dashboard;
