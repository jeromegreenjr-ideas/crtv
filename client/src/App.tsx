import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useToast } from "@/hooks/use-toast";

// Layout components
import { AppLayout } from "@/components/layout/app-layout";

// Pages
import Landing from "@/pages/landing";
import Home from "@/pages/home";
import Dashboard from "@/pages/dashboard";
import SubmitIdea from "@/pages/submit-idea";
import MyIdeas from "@/pages/my-ideas";
import ProjectBoardPage from "@/pages/project-board";
import TaskManager from "@/pages/task-manager";
import Communication from "@/pages/communication";
import TestRoleSwitch from "@/pages/test-role-switch";
import Profile from "@/pages/profile";
import NotFound from "@/pages/not-found";
import StakeholderProjectBoard from "@/pages/stakeholder-project-board";
import StakeholderReports from "@/pages/stakeholder-reports";
import ProducerDashboard from "@/pages/producer-dashboard";
import OptimizedProjectsPage from "@/pages/optimized-projects";



function Router() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    if (user) {
      // Check if this was a signup intent from landing page
      const authIntent = localStorage.getItem('authIntent');
      const hasOnboardingCompleted = (user as any).onboardingCompleted;
      
      if (authIntent === 'signup' || !hasOnboardingCompleted) {
        setShowOnboarding(true);
        // Clear the authIntent after handling it
        localStorage.removeItem('authIntent');
      }
    }
  }, [user]);

  // Handle unauthorized errors globally
  useEffect(() => {
    const handleUnauthorizedError = (error: any) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Session Expired",
          description: "You are logged out. Redirecting to login...",
          variant: "destructive",
        });
        // User will be redirected to landing page automatically by logout
      }
    };

    window.addEventListener("unhandledrejection", (event) => {
      handleUnauthorizedError(event.reason);
    });

    return () => {
      window.removeEventListener("unhandledrejection", () => {});
    };
  }, [toast]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Switch>
        <Route path="/" component={Landing} />
        <Route component={Landing} />
      </Switch>
    );
  }

  // Redirect authenticated users to their appropriate dashboard
  const shouldRedirectToRoleDashboard = () => {
    const currentPath = window.location.pathname;
    
    // Don't redirect if already on a valid page
    if (currentPath !== "/" && !currentPath.includes("login") && !currentPath.includes("signup")) {
      return false;
    }
    
    // Redirect based on user role
    if (user?.role === "producer") {
      window.location.href = "/producer/dashboard";
      return true;
    } else if (user?.role === "stakeholder") {
      window.location.href = "/dashboard";
      return true;
    }
    
    return false;
  };

  // Check if we need to redirect on initial auth
  if (user && shouldRedirectToRoleDashboard()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Redirecting to your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/dashboard">
          <AppLayout>
            <Dashboard />
          </AppLayout>
        </Route>
        <Route path="/submit-idea">
          <AppLayout>
            <SubmitIdea />
          </AppLayout>
        </Route>

        <Route path="/projects">
          <AppLayout>
            <MyIdeas />
          </AppLayout>
        </Route>
        <Route path="/projects/optimized">
          <OptimizedProjectsPage />
        </Route>
        <Route path="/reports">
          <AppLayout>
            <StakeholderReports />
          </AppLayout>
        </Route>
        <Route path="/project-board">
          <AppLayout>
            <ProjectBoardPage />
          </AppLayout>
        </Route>
        <Route path="/task-manager">
          <AppLayout>
            <TaskManager />
          </AppLayout>
        </Route>
        <Route path="/communication">
          <AppLayout>
            <Communication />
          </AppLayout>
        </Route>
        <Route path="/test-role-switch">
          <AppLayout>
            <TestRoleSwitch />
          </AppLayout>
        </Route>
        <Route path="/profile">
          <AppLayout>
            <Profile />
          </AppLayout>
        </Route>
        <Route path="/stakeholder/project-board/:ideaId">
          <AppLayout>
            <StakeholderProjectBoard />
          </AppLayout>
        </Route>
        <Route path="/producer/dashboard">
          <AppLayout>
            <ProducerDashboard />
          </AppLayout>
        </Route>
        {/* Legacy producer dashboard route */}
        <Route path="/producer-dashboard">
          <AppLayout>
            <ProducerDashboard />
          </AppLayout>
        </Route>
        <Route component={NotFound} />
      </Switch>
      
      <OnboardingFlow
        isOpen={showOnboarding}
        onClose={() => setShowOnboarding(false)}
      />
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
