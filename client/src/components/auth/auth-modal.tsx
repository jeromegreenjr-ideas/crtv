import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Briefcase, Zap, CheckCircle } from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: "login" | "signup";
}

function AuthModal({ isOpen, onClose, mode }: AuthModalProps) {
  const handleAuth = () => {
    // Store the intent for new users (signup vs login)
    if (mode === "signup") {
      localStorage.setItem('authIntent', 'signup');
    } else {
      localStorage.setItem('authIntent', 'login');
    }
    
    // Redirect to Replit Auth
    window.location.href = "/api/login";
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl">
            {mode === "login" ? "Welcome Back" : "Join CRTV Studio"}
          </DialogTitle>
          <DialogDescription className="text-center">
            {mode === "login" 
              ? "Sign in with your Replit account to access your projects." 
              : "Create your account and start transforming ideas into reality."
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <Card>
            <CardHeader className="text-center pb-4">
              <div className="mx-auto w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mb-4">
                {mode === "login" ? (
                  <User className="w-8 h-8 text-white" />
                ) : (
                  <Briefcase className="w-8 h-8 text-white" />
                )}
              </div>
              <CardTitle className="text-lg">
                {mode === "login" ? "Continue Your Journey" : "Start Your Creative Journey"}
              </CardTitle>
              <CardDescription>
                {mode === "login" 
                  ? "Access your dashboard and continue working on your projects."
                  : "Join thousands of creators transforming ideas into reality."
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {mode === "signup" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    </div>
                    <span className="text-sm">AI-powered skill assessment</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <Zap className="w-4 h-4 text-blue-600" />
                    </div>
                    <span className="text-sm">Instant project matching</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                      <User className="w-4 h-4 text-purple-600" />
                    </div>
                    <span className="text-sm">Role-based workflows</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                      <Briefcase className="w-4 h-4 text-orange-600" />
                    </div>
                    <span className="text-sm">Professional onboarding</span>
                  </div>
                </div>
              )}
              <Button 
                onClick={handleAuth}
                size="lg"
                className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
              >
                <User className="w-4 h-4 mr-2" />
                {mode === "login" ? "Sign In with Replit" : "Get Started with Replit"}
              </Button>
              {mode === "signup" && (
                <p className="text-xs text-center text-gray-500">
                  New users will be guided through our onboarding process to set up their profile and preferences.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export { AuthModal };