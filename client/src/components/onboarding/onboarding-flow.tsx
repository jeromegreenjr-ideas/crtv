import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { MultiStepForm } from "@/components/ui/multi-step-form";
import { RoleSelection } from "./role-selection";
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
    role: user?.role || "source",
    preferences: {},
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

  const handleComplete = () => {
    updateUserMutation.mutate({
      role: formData.role,
      onboardingCompleted: true,
    });
  };

  const handleRoleChange = (role: string) => {
    setFormData(prev => ({ ...prev, role }));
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
    {
      title: "Welcome to CRTV Studio",
      content: (
        <div className="space-y-4">
          <p className="text-gray-600">
            Great! You've selected <strong>{formData.role}</strong> as your role.
          </p>
          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">What's next?</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Explore your personalized dashboard</li>
              <li>• Start collaborating with your team</li>
              <li>• Submit your first idea or project</li>
              <li>• Track progress on ongoing projects</li>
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
