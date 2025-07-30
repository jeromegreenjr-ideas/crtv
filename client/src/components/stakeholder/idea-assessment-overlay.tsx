import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { 
  Lightbulb, 
  Target, 
  TrendingUp, 
  CheckCircle,
  BarChart3,
  Users,
  Calendar,
  DollarSign 
} from "lucide-react";

interface IdeaAssessmentOverlayProps {
  ideaText: string;
  onComplete: (assessment: any) => void;
}

export function IdeaAssessmentOverlay({ ideaText, onComplete }: IdeaAssessmentOverlayProps) {
  const [progress, setProgress] = useState(0);
  const [currentPhase, setCurrentPhase] = useState(0);
  const [isComplete, setIsComplete] = useState(false);

  const assessmentPhases = [
    {
      icon: Lightbulb,
      title: "Analyzing Innovation",
      description: "Evaluating creative potential and uniqueness",
      duration: 1500
    },
    {
      icon: Target,
      title: "Market Feasibility",
      description: "Assessing market demand and competition",
      duration: 1500
    },
    {
      icon: TrendingUp,
      title: "Growth Potential",
      description: "Calculating scalability and revenue opportunities",
      duration: 1500
    },
    {
      icon: Users,
      title: "Resource Planning",
      description: "Identifying required team and skillsets",
      duration: 1500
    },
    {
      icon: Calendar,
      title: "Timeline Estimation",
      description: "Breaking down project phases and milestones",
      duration: 2000
    }
  ];

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    let startTime = Date.now();
    
    const runAssessment = async () => {
      for (let phase = 0; phase < assessmentPhases.length; phase++) {
        setCurrentPhase(phase);
        
        // Animate progress for this phase
        const phaseStartProgress = (phase / assessmentPhases.length) * 100;
        const phaseEndProgress = ((phase + 1) / assessmentPhases.length) * 100;
        const phaseDuration = assessmentPhases[phase].duration;
        
        await new Promise(resolve => {
          const animateProgress = () => {
            const elapsed = Date.now() - startTime;
            const phaseElapsed = elapsed - (phase * 1500); // Approximate previous phases
            const phaseProgress = Math.min(phaseElapsed / phaseDuration, 1);
            const currentProgress = phaseStartProgress + (phaseProgress * (phaseEndProgress - phaseStartProgress));
            
            setProgress(Math.min(currentProgress, 100));
            
            if (phaseProgress < 1) {
              timeoutId = setTimeout(animateProgress, 50);
            } else {
              resolve(void 0);
            }
          };
          animateProgress();
        });
      }
      
      // Complete the assessment
      setProgress(100);
      setIsComplete(true);
      
      // Simulate API call for idea assessment
      setTimeout(async () => {
        try {
          const response = await fetch('/api/ideas/assess', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ description: ideaText })
          });
          
          if (response.ok) {
            const assessment = await response.json();
            onComplete(assessment);
          } else {
            // Fallback assessment for demo
            const fallbackAssessment = {
              innovationScore: 7.8,
              feasibilityScore: 8.2,
              marketPotential: 7.5,
              overallScore: 7.8,
              estimatedPhases: 5,
              estimatedTasks: 23,
              estimatedTimeline: "3-4 months"
            };
            onComplete(fallbackAssessment);
          }
        } catch (error) {
          console.error('Assessment error:', error);
          // Fallback assessment
          const fallbackAssessment = {
            innovationScore: 7.8,
            feasibilityScore: 8.2,
            marketPotential: 7.5,
            overallScore: 7.8,
            estimatedPhases: 5,
            estimatedTasks: 23,
            estimatedTimeline: "3-4 months"
          };
          onComplete(fallbackAssessment);
        }
      }, 1000);
    };

    runAssessment();

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [ideaText, onComplete]);

  const CurrentIcon = assessmentPhases[currentPhase]?.icon || Lightbulb;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full mx-4 animate-in fade-in zoom-in duration-300">
        <div className="text-center space-y-6">
          {/* Header */}
          <div className="space-y-2">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
              <BarChart3 className="w-8 h-8 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">
              Assessing Your Idea
            </h2>
            <p className="text-gray-600">
              Our AI is analyzing your idea across multiple dimensions
            </p>
          </div>

          {/* Progress */}
          <div className="space-y-4">
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div 
                className="bg-gradient-to-r from-blue-500 to-purple-600 h-3 rounded-full transition-all duration-300 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="text-sm font-medium text-gray-700">
              {Math.round(progress)}% Complete
            </div>
          </div>

          {/* Current Phase */}
          {!isComplete && (
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <CurrentIcon className="w-5 h-5 text-blue-600 animate-pulse" />
                  </div>
                  <div className="text-left">
                    <div className="font-medium text-blue-900">
                      {assessmentPhases[currentPhase]?.title}
                    </div>
                    <div className="text-sm text-blue-700">
                      {assessmentPhases[currentPhase]?.description}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Completion State */}
          {isComplete && (
            <Card className="border-green-200 bg-green-50">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  </div>
                  <div className="text-left">
                    <div className="font-medium text-green-900">
                      Assessment Complete
                    </div>
                    <div className="text-sm text-green-700">
                      Preparing your personalized results...
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Assessment Phases Preview */}
          <div className="grid grid-cols-5 gap-2">
            {assessmentPhases.map((phase, index) => {
              const PhaseIcon = phase.icon;
              const isCompleted = index < currentPhase || isComplete;
              const isCurrent = index === currentPhase && !isComplete;
              
              return (
                <div 
                  key={index}
                  className={`p-2 rounded-lg transition-all duration-300 ${
                    isCompleted 
                      ? 'bg-green-100 text-green-600' 
                      : isCurrent 
                        ? 'bg-blue-100 text-blue-600 scale-110' 
                        : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  <PhaseIcon className="w-4 h-4 mx-auto" />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}