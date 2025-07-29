import { useState } from "react";
import { SkillAssessmentForm, AssessmentResults } from "./skill-assessment-form";

interface AssessmentResult {
  overallScore: number;
  skillScores: Record<string, {
    score: number;
    confidence: number;
    reasoning: string;
    strengths: string[];
    improvementAreas: string[];
  }>;
  recommendedTier: number;
  recommendedCategories: string[];
  feedback: string;
  nextSteps: string[];
}

interface ProducerOnboardingProps {
  onComplete: (assessmentData?: AssessmentResult) => void;
}

export function ProducerOnboarding({ onComplete }: ProducerOnboardingProps) {
  const [step, setStep] = useState<"assessment" | "results">("assessment");
  const [assessmentResult, setAssessmentResult] = useState<AssessmentResult | null>(null);

  const handleAssessmentComplete = (result: AssessmentResult) => {
    setAssessmentResult(result);
    setStep("results");
  };

  const handleSkipAssessment = () => {
    onComplete(); // Continue without assessment data
  };

  const handleContinueFromResults = () => {
    onComplete(assessmentResult || undefined); // Pass assessment data to parent
  };

  if (step === "assessment") {
    return (
      <SkillAssessmentForm
        onAssessmentComplete={handleAssessmentComplete}
        onSkip={handleSkipAssessment}
      />
    );
  }

  if (step === "results" && assessmentResult) {
    return (
      <AssessmentResults
        result={assessmentResult}
        onContinue={handleContinueFromResults}
      />
    );
  }

  return null;
}