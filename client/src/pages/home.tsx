import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Dashboard } from "./dashboard";

export default function Home() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  // Redirect to dashboard for authenticated users
  if (user) {
    setLocation("/dashboard");
    return null;
  }

  return <Dashboard />;
}
