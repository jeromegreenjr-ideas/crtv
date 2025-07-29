import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { RoleSelectionPage } from "./role-selection-page";
import { IdeaSubmissionStep } from "./idea-submission-step";
import { SkillAssessmentForm } from "../producer/skill-assessment-form";
import { AccountCreationModal } from "../auth/account-creation-modal";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useLocation } from "wouter";

interface OnboardingFlowProps {
  isOpen: boolean;
  onClose: () => void;
}

export function OnboardingFlow({ isOpen, onClose }: OnboardingFlowProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    role: user?.role || "stakeholder",
    preferences: {},
    submission: null as any,
  });

  const updateUserMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("PATCH", `/api/users/${user?.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Welcome to CRTV Studio!",
        description: "Your account has been set up successfully.",
      });
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to complete onboarding. Please try again.",
        variant: "destructive",
      });
    },
  });

  const createProjectMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/projects", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create project. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleComplete = async () => {
    // Stakeholder submission is now handled directly through the API during the submission step
    // No need to create project here as it's automatically created by the stakeholder endpoint

    // Complete user onboarding
    updateUserMutation.mutate({
      role: formData.role,
      onboardingCompleted: true,
    });
  };

  const handleRoleChange = (role: string) => {
    setFormData(prev => ({ ...prev, role: role as "stakeholder" | "director" | "project_manager" | "producer" | "hr" }));
  };

  const handleSubmissionComplete = (submission: any) => {
    setFormData(prev => ({ ...prev, submission }));
  };

  const steps = [
    {
      title: "Choose Your Role",
      content: (
        <RoleSelection
          selectedRole={formData.role}
          onRoleChange={handleRoleChange}
        />
      ),
      isValid: !!formData.role,
    },
    ...(formData.role === "stakeholder" ? [
      {
        title: "Share Your Vision",
        content: (
          <IdeaSubmissionStep
            onSubmissionComplete={handleSubmissionComplete}
          />
        ),
        isValid: !!formData.submission,
      },
    ] : []),
    {
      title: "Welcome to CRTV Studio",
      content: (
        <div className="space-y-4">
          <p className="text-gray-600">
            Great! You've selected <strong>{formData.role}</strong> as your role.
            {formData.role === "stakeholder" && formData.submission && (
              <>
                {" "}Your {formData.submission.type} "<strong>{formData.submission.title}</strong>" has been organized into project phases and submitted for review.
              </>
            )}
          </p>
          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">What's next?</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              {formData.role === "stakeholder" ? (
                <>
                  <li>• Your submission will be reviewed by directors</li>
                  <li>• Track your project's progress on the dashboard</li>
                  <li>• Collaborate with assigned team members</li>
                  <li>• Submit additional ideas or objectives</li>
                </>
              ) : formData.role === "director" ? (
                <>
                  <li>• Review and approve submitted ideas and objectives</li>
                  <li>• Assign projects to project managers</li>
                  <li>• Provide strategic guidance and feedback</li>
                  <li>• Monitor project progress and outcomes</li>
                </>
              ) : formData.role === "project_manager" ? (
                <>
                  <li>• Manage assigned projects and timelines</li>
                  <li>• Coordinate with team members and stakeholders</li>
                  <li>• Track project milestones and deliverables</li>
                  <li>• Assign tasks to producers and team members</li>
                </>
              ) : (
                <>
                  <li>• Execute assigned tasks and deliverables</li>
                  <li>• Collaborate with project managers and team</li>
                  <li>• Update task progress and status</li>
                  <li>• Contribute to project success</li>
                </>
              )}
            </ul>
          </div>
        </div>
      ),
      isValid: true,
    },
  ];

  if (!user) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl w-full h-full sm:h-auto sm:max-h-[90vh] overflow-y-auto p-0 sm:rounded-lg rounded-none fixed inset-0 sm:inset-auto sm:left-[50%] sm:top-[50%] sm:translate-x-[-50%] sm:translate-y-[-50%] translate-x-0 translate-y-0">
        <div className="p-4 sm:p-6 pb-safe">
          <MultiStepForm
            title="Welcome to CRTV Studio"
            steps={steps}
            currentStep={currentStep}
            onStepChange={setCurrentStep}
            onComplete={handleComplete}
            isLoading={updateUserMutation.isPending}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
