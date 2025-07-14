import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Step {
  title: string;
  content: React.ReactNode;
  isValid: boolean;
}

interface MultiStepFormProps {
  title: string;
  steps: Step[];
  currentStep: number;
  onStepChange: (step: number) => void;
  onComplete: () => void;
  isLoading?: boolean;
}

export function MultiStepForm({
  title,
  steps,
  currentStep,
  onStepChange,
  onComplete,
  isLoading = false,
}: MultiStepFormProps) {
  const progress = ((currentStep + 1) / steps.length) * 100;

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      onStepChange(currentStep + 1);
    } else {
      onComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      onStepChange(currentStep - 1);
    }
  };

  const isLastStep = currentStep === steps.length - 1;
  const canProceed = steps[currentStep]?.isValid;

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="text-center">{title}</CardTitle>
        <div className="space-y-2">
          <Progress value={progress} className="w-full" />
          <p className="text-sm text-gray-600 text-center">
            Step {currentStep + 1} of {steps.length}
          </p>
        </div>
      </CardHeader>
      <CardContent>
        <div className="min-h-[400px]">
          <h3 className="text-lg font-semibold mb-4">
            {steps[currentStep]?.title}
          </h3>
          <div className="mb-8">
            {steps[currentStep]?.content}
          </div>
        </div>
        
        <div className="flex justify-between items-center pt-6 border-t">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentStep === 0}
            className="flex items-center"
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Previous
          </Button>
          
          <div className="flex space-x-2">
            {steps.map((_, index) => (
              <div
                key={index}
                className={`w-3 h-3 rounded-full ${
                  index === currentStep
                    ? "bg-blue-600"
                    : index < currentStep
                    ? "bg-green-600"
                    : "bg-gray-300"
                }`}
              />
            ))}
          </div>
          
          <Button
            onClick={handleNext}
            disabled={!canProceed || isLoading}
            className="flex items-center"
          >
            {isLoading ? (
              "Loading..."
            ) : isLastStep ? (
              "Complete"
            ) : (
              <>
                Next
                <ChevronRight className="h-4 w-4 ml-2" />
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}