import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useEffect } from "react";

export default function Home() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (user) {
      // Redirect based on user role
      switch (user.role) {
        case "stakeholder":
          setLocation("/dashboard");
          break;
        case "producer":
          setLocation("/producer/dashboard");
          break;
        case "project_manager":
          setLocation("/project-board");
          break;
        case "director":
          setLocation("/dashboard");
          break;
        case "hr":
          setLocation("/dashboard");
          break;
        default:
          setLocation("/dashboard");
      }
    }
  }, [user, setLocation]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-gray-600">Redirecting to your dashboard...</p>
      </div>
    </div>
  );
}
