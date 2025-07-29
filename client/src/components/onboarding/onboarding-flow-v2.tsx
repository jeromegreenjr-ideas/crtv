import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { RoleSelectionPage } from "./role-selection-page";
import { IdeaSubmissionStep } from "./idea-submission-step";
import { SkillAssessmentForm } from "../producer/skill-assessment-form";
import { AccountCreationModal } from "../auth/account-creation-modal";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

type OnboardingStep = "role-selection" | "stakeholder-assessment" | "producer-assessment" | "account-creation";
type UserRole = "stakeholder" | "producer";
type ProducerSubRole = "director" | "project_manager" | "producer" | "hr";

interface OnboardingFlowV2Props {
  isOpen?: boolean;
  onClose?: () => void;
}

export function OnboardingFlowV2({ isOpen = true, onClose }: OnboardingFlowV2Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  
  const [currentStep, setCurrentStep] = useState<OnboardingStep>("role-selection");
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [producerSubRole, setProducerSubRole] = useState<ProducerSubRole | null>(null);
  const [assessmentData, setAssessmentData] = useState<any>(null);
  const [ideaObjectiveId, setIdeaObjectiveId] = useState<number | null>(null);
  const [showAccountCreation, setShowAccountCreation] = useState(false);

  // Handle back navigation
  const handleBack = () => {
    if (currentStep === "stakeholder-assessment" || currentStep === "producer-assessment") {
      setCurrentStep("role-selection");
      setSelectedRole(null);
      setAssessmentData(null);
      setIdeaObjectiveId(null);
    } else if (currentStep === "account-creation") {
      if (selectedRole === "stakeholder") {
        setCurrentStep("stakeholder-assessment");
      } else {
        setCurrentStep("producer-assessment");
      }
      setShowAccountCreation(false);
    }
  };

  // Handle role selection
  const handleRoleSelection = (role: UserRole) => {
    setSelectedRole(role);
    if (role === "stakeholder") {
      setCurrentStep("stakeholder-assessment");
    } else {
      setCurrentStep("producer-assessment");
    }
  };

  // Handle stakeholder idea submission
  const handleIdeaSubmission = (submission: any) => {
    // Store the submission data and idea ID
    setAssessmentData(submission);
    if (submission.ideaObjectiveId) {
      setIdeaObjectiveId(submission.ideaObjectiveId);
    }
    // Move to account creation
    setCurrentStep("account-creation");
    setShowAccountCreation(true);
  };

  // Handle producer skill assessment
  const handleSkillAssessment = (assessment: any) => {
    setAssessmentData(assessment);
    // For producers, we need to determine their sub-role based on skills
    determineProducerSubRole(assessment);
    // Move to account creation
    setCurrentStep("account-creation");
    setShowAccountCreation(true);
  };

  // Determine producer sub-role based on assessment
  const determineProducerSubRole = (assessment: any) => {
    // Logic to determine if they are director, project manager, producer, or HR
    // For now, default to producer
    setProducerSubRole("producer");
  };

  // Handle account creation
  const handleAccountCreation = (accountData: any) => {
    // Include role and assessment data in account creation
    const userData = {
      ...accountData,
      role: selectedRole,
      producerSubRole: selectedRole === "producer" ? producerSubRole : null,
      ideaObjectiveId: ideaObjectiveId,
      assessmentData: assessmentData,
    };

    // Account creation will be handled by AccountCreationModal
    // After successful creation, it will reload the page and user will be logged in
  };

  // Determine the routing after account creation based on role
  const getRedirectPath = () => {
    if (selectedRole === "stakeholder") {
      return "/dashboard";
    } else if (selectedRole === "producer") {
      switch (producerSubRole) {
        case "director":
          return "/dashboard";
        case "project_manager":
          return "/dashboard";
        case "hr":
          return "/dashboard";
        default:
          return "/dashboard";
      }
    }
    return "/dashboard";
  };

  // Render current step
  const renderCurrentStep = () => {
    switch (currentStep) {
      case "role-selection":
        return <RoleSelectionPage onSelectRole={handleRoleSelection} />;
      
      case "stakeholder-assessment":
        return (
          <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50 p-4">
            <div className="max-w-4xl mx-auto">
              <Button 
                variant="ghost" 
                onClick={handleBack}
                className="mb-4 flex items-center gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to role selection
              </Button>
              <IdeaSubmissionStep onSubmissionComplete={handleIdeaSubmission} />
            </div>
          </div>
        );
      
      case "producer-assessment":
        return (
          <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-4">
            <div className="max-w-4xl mx-auto">
              <Button 
                variant="ghost" 
                onClick={handleBack}
                className="mb-4 flex items-center gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to role selection
              </Button>
              <SkillAssessmentForm onAssessmentComplete={handleSkillAssessment} />
            </div>
          </div>
        );
      
      case "account-creation":
        return null; // AccountCreationModal will be shown as a modal
    }
  };

  // Don't render anything if not open
  if (!isOpen) return null;

  return (
    <>
      {renderCurrentStep()}
      
      {showAccountCreation && (
        <AccountCreationModal
          isOpen={showAccountCreation}
          onClose={() => {
            setShowAccountCreation(false);
            handleBack();
          }}
          role={selectedRole || "stakeholder"}
          producerSubRole={producerSubRole}
          ideaObjectiveId={ideaObjectiveId}
          assessmentData={assessmentData}
        />
      )}
    </>
  );
}