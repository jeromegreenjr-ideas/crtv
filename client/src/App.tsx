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
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MobileNav } from "@/components/layout/mobile-nav";

// Pages
import Landing from "@/pages/landing";
import Home from "@/pages/home";
import Dashboard from "@/pages/dashboard";
import SubmitIdea from "@/pages/submit-idea";
import MyIdeas from "@/pages/my-ideas";
import ProjectBoardPage from "@/pages/project-board";
import TaskManager from "@/pages/task-manager";
import Communication from "@/pages/communication";
import NotFound from "@/pages/not-found";

function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Mobile Navigation */}
      <MobileNav />
      
      {/* Desktop Layout */}
      <div className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col min-h-0">
          <Header />
          <main className="flex-1 overflow-y-auto bg-gray-50 pt-16 pb-16 lg:pt-0 lg:pb-0 custom-scrollbar">
            <div className="min-h-full">
              {children}
            </div>
          </main>
        </div>
      </div>
    </>
  );
}

function Router() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    if (user && !(user as any).onboardingCompleted) {
      setShowOnboarding(true);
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
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 1000);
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
        <Route path="/my-ideas">
          <AppLayout>
            <MyIdeas />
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
