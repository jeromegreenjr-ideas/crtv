import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { MultiStepForm } from "@/components/ui/multi-step-form";
import { RoleSelection } from "./role-selection";
import { IdeaSubmissionStep } from "./idea-submission-step";
import { Dialog, DialogContent } from "@/components/ui/dialog";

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
    // If user is a stakeholder and has submitted an idea/objective, create the project
    if (formData.role === "stakeholder" && formData.submission) {
      const submission = formData.submission;
      const assessment = submission.assessment;
      
      await createProjectMutation.mutateAsync({
        title: submission.title,
        description: submission.description,
        type: submission.type,
        status: "ideas",
        priority: assessment.overallScore >= 7 ? "high" : assessment.overallScore >= 5 ? "medium" : "low",
        brief: assessment.feedback,
        objectives: assessment.recommendations,
        tags: submission.targetAudience ? [submission.targetAudience] : [],
        qualityScore: assessment.qualityScore,
        feasibilityScore: assessment.feasibilityScore,
        innovationScore: assessment.innovationScore,
        marketPotential: assessment.marketPotential,
        overallScore: assessment.overallScore,
        aiAssessment: assessment.feedback,
        recommendations: assessment.recommendations,
        risks: assessment.risks,
        nextSteps: assessment.nextSteps,
      });
    }

    // Complete user onboarding
    updateUserMutation.mutate({
      role: formData.role,
      onboardingCompleted: true,
    });
  };

  const handleRoleChange = (role: string) => {
    setFormData(prev => ({ ...prev, role }));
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
                {" "}Your {formData.submission.type} "<strong>{formData.submission.title}</strong>" has been submitted for review.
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
      <DialogContent className="max-w-2xl">
        <MultiStepForm
          title="Welcome to CRTV Studio"
          steps={steps}
          currentStep={currentStep}
          onStepChange={setCurrentStep}
          onComplete={handleComplete}
          isLoading={updateUserMutation.isPending}
        />
      </DialogContent>
    </Dialog>
  );
}
