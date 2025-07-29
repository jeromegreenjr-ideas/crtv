import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Lightbulb, Users, Zap, Target, LogIn, UserPlus } from "lucide-react";
import { AuthModal } from "../components/auth/auth-modal";

export default function Landing() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [showOnboarding, setShowOnboarding] = useState(false);

  const openAuthModal = (mode: "login" | "signup") => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="flex items-center justify-center mb-6">
            <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mr-4">
              <span className="text-white font-bold text-xl">C</span>
            </div>
            <h1 className="text-4xl font-bold text-gray-900">CRTV Studio</h1>
          </div>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Streamline idea development and transform concepts into reality through 
            collaborative project management and AI-powered insights.
          </p>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Lightbulb className="h-6 w-6 text-blue-600" />
              </div>
              <CardTitle className="text-lg">Idea Submission</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 text-sm">
                Submit and validate ideas through our guided workflow with AI-powered assessment.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Users className="h-6 w-6 text-purple-600" />
              </div>
              <CardTitle className="text-lg">Role-Based Collaboration</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 text-sm">
                Customized workflows for Sources, Directors, Project Managers, and Producers.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Zap className="h-6 w-6 text-green-600" />
              </div>
              <CardTitle className="text-lg">AI-Powered Insights</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 text-sm">
                Get intelligent feedback, brief generation, and task suggestions powered by AI.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Target className="h-6 w-6 text-orange-600" />
              </div>
              <CardTitle className="text-lg">Progress Tracking</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 text-sm">
                Visual project boards and comprehensive progress tracking across all stages.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* CTA */}
        <div className="text-center">
          <Card className="max-w-2xl mx-auto">
            <CardContent className="p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Ready to transform your ideas into reality?
              </h2>
              <p className="text-gray-600 mb-6">
                Join CRTV Studio and experience the future of collaborative project management.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <Button 
                  size="lg" 
                  variant="outline"
                  onClick={() => openAuthModal("login")}
                  className="w-full sm:w-auto"
                >
                  <LogIn className="w-4 h-4 mr-2" />
                  Log In
                </Button>
                <Button 
                  size="lg" 
                  onClick={() => openAuthModal("signup")}
                  className="w-full sm:w-auto bg-primary hover:bg-primary/90"
                >
                  <UserPlus className="w-4 h-4 mr-2" />
                  Sign Up
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Auth Modal */}
      <AuthModal 
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        mode={authMode}
        onStartOnboarding={() => setShowOnboarding(true)}
      />

      {/* Onboarding Flow */}
      {showOnboarding && (
        <div className="fixed inset-0 bg-white z-50">
          <div className="p-8">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold">Welcome to CRTV Studio</h1>
              <p className="text-gray-600 mt-2">Let's set up your profile and get you started</p>
            </div>
            <div className="max-w-md mx-auto">
              <button 
                onClick={() => setShowOnboarding(false)}
                className="text-blue-600 hover:underline"
              >
                ← Back to login
              </button>
              <p className="mt-4 text-gray-600">
                Onboarding flow will be implemented here with role selection, skill assessment, 
                and email/password collection at the end.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
