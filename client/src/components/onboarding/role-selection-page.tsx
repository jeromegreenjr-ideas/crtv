import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Lightbulb, Palette, ArrowRight } from "lucide-react";

interface RoleSelectionPageProps {
  onSelectRole: (role: "stakeholder" | "producer") => void;
}

export function RoleSelectionPage({ onSelectRole }: RoleSelectionPageProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-blue-50 p-4">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Welcome to CRTV Studio</h1>
          <p className="text-xl text-gray-600">Choose your role to get started</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Stakeholder Card */}
          <Card className="hover:shadow-xl transition-shadow cursor-pointer border-2 hover:border-purple-500">
            <CardContent className="p-8">
              <div className="flex justify-center mb-6">
                <div className="w-20 h-20 bg-purple-100 rounded-full flex items-center justify-center">
                  <Lightbulb className="w-10 h-10 text-purple-600" />
                </div>
              </div>
              <h2 className="text-2xl font-bold text-center mb-4">Idea Owner</h2>
              <p className="text-gray-600 text-center mb-6">
                Transform your vision into reality. Submit your ideas or business objectives and let our creative network bring them to life through our AI-powered project management system.
              </p>
              <ul className="space-y-2 mb-6 text-sm text-gray-600">
                <li className="flex items-start">
                  <span className="text-purple-500 mr-2">•</span>
                  Submit ideas and objectives
                </li>
                <li className="flex items-start">
                  <span className="text-purple-500 mr-2">•</span>
                  Get AI-powered project assessment
                </li>
                <li className="flex items-start">
                  <span className="text-purple-500 mr-2">•</span>
                  Track project progress in real-time
                </li>
                <li className="flex items-start">
                  <span className="text-purple-500 mr-2">•</span>
                  Collaborate with creative professionals
                </li>
              </ul>
              <Button 
                onClick={() => onSelectRole("stakeholder")}
                className="w-full bg-purple-600 hover:bg-purple-700"
              >
                I'm an Idea Owner
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>

          {/* Producer Card */}
          <Card className="hover:shadow-xl transition-shadow cursor-pointer border-2 hover:border-blue-500">
            <CardContent className="p-8">
              <div className="flex justify-center mb-6">
                <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center">
                  <Palette className="w-10 h-10 text-blue-600" />
                </div>
              </div>
              <h2 className="text-2xl font-bold text-center mb-4">Creative Professional</h2>
              <p className="text-gray-600 text-center mb-6">
                Join our creative network and work on exciting projects. Showcase your skills, get matched with projects that fit your expertise, and grow your career.
              </p>
              <ul className="space-y-2 mb-6 text-sm text-gray-600">
                <li className="flex items-start">
                  <span className="text-blue-500 mr-2">•</span>
                  Showcase your creative skills
                </li>
                <li className="flex items-start">
                  <span className="text-blue-500 mr-2">•</span>
                  Get AI-powered skill assessment
                </li>
                <li className="flex items-start">
                  <span className="text-blue-500 mr-2">•</span>
                  Receive matched project assignments
                </li>
                <li className="flex items-start">
                  <span className="text-blue-500 mr-2">•</span>
                  Build your professional portfolio
                </li>
              </ul>
              <Button 
                onClick={() => onSelectRole("producer")}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                I'm a Creative
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </div>

        <p className="text-center text-sm text-gray-500 mt-8">
          Already have an account? <a href="/" className="text-blue-600 hover:underline">Sign in</a>
        </p>
      </div>
    </div>
  );
}