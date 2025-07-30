import { useState, useEffect } from "react";
import { Brain, Zap, Target, Star, Clock, CheckCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface AssessmentLoadingOverlayProps {
  isVisible: boolean;
}

const loadingMessages = [
  { icon: Brain, message: "Analyzing your professional experience...", duration: 2000 },
  { icon: Zap, message: "Evaluating your skill portfolio...", duration: 2000 },
  { icon: Target, message: "Assessing your creative specialization...", duration: 2000 },
  { icon: Star, message: "Calculating your tier level...", duration: 1500 },
  { icon: CheckCircle, message: "Finalizing your assessment report...", duration: 500 }
];

export function AssessmentLoadingOverlay({ isVisible }: AssessmentLoadingOverlayProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isVisible) {
      setCurrentStep(0);
      setProgress(0);
      return;
    }

    let totalDuration = 0;
    const intervals: NodeJS.Timeout[] = [];

    loadingMessages.forEach((step, index) => {
      const timeout = setTimeout(() => {
        setCurrentStep(index);
        setProgress(((index + 1) / loadingMessages.length) * 100);
      }, totalDuration);
      
      intervals.push(timeout);
      totalDuration += step.duration;
    });

    return () => {
      intervals.forEach(interval => clearTimeout(interval));
    };
  }, [isVisible]);

  if (!isVisible) return null;

  const currentMessage = loadingMessages[currentStep];
  const IconComponent = currentMessage?.icon || Brain;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center animate-in fade-in duration-300">
      <Card className="w-full max-w-md mx-4 animate-in slide-in-from-bottom-4 duration-500">
        <CardContent className="p-8 text-center">
          {/* Animated Icon */}
          <div className="mx-auto w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mb-6 animate-pulse">
            <IconComponent className="w-8 h-8 text-white" />
          </div>

          {/* Title */}
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            AI Assessment in Progress
          </h3>
          
          {/* Current Message */}
          <p className="text-gray-600 mb-6 min-h-[24px] transition-all duration-300">
            {currentMessage?.message || "Preparing your assessment..."}
          </p>

          {/* Progress Bar */}
          <div className="space-y-2">
            <Progress value={progress} className="h-2" />
            <p className="text-sm text-gray-500">
              {Math.round(progress)}% Complete
            </p>
          </div>

          {/* Time Estimate */}
          <div className="flex items-center justify-center mt-4 text-sm text-gray-500">
            <Clock className="w-4 h-4 mr-2" />
            <span>This usually takes 6-8 seconds</span>
          </div>

          {/* Floating Icons Animation */}
          <div className="relative mt-6 h-12 overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center space-x-4">
              {[Brain, Zap, Target, Star].map((Icon, index) => (
                <div
                  key={index}
                  className={`w-6 h-6 text-gray-400 transition-all duration-1000 ${
                    currentStep >= index ? 'text-blue-500 scale-110' : ''
                  }`}
                  style={{
                    animationDelay: `${index * 0.2}s`,
                    animation: currentStep >= index ? 'bounce 0.5s ease-in-out' : 'none'
                  }}
                >
                  <Icon className="w-full h-full" />
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}