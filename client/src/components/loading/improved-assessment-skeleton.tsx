import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { 
  Lightbulb, 
  Target, 
  TrendingUp, 
  Users,
  Calendar,
  Zap 
} from "lucide-react";

interface ImprovedAssessmentSkeletonProps {
  currentPhase: number;
  progress: number;
  phaseName?: string;
  phaseDescription?: string;
}

const phases = [
  { icon: Lightbulb, name: "Innovation Analysis", color: "text-yellow-500" },
  { icon: Target, name: "Market Feasibility", color: "text-blue-500" },
  { icon: TrendingUp, name: "Growth Potential", color: "text-green-500" },
  { icon: Users, name: "Resource Planning", color: "text-purple-500" },
  { icon: Calendar, name: "Timeline Estimation", color: "text-orange-500" }
];

export function ImprovedAssessmentSkeleton({ 
  currentPhase, 
  progress, 
  phaseName = "Analyzing...", 
  phaseDescription = "Processing your idea..." 
}: ImprovedAssessmentSkeletonProps) {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
      <Card className="w-full max-w-2xl mx-4 bg-white">
        <CardHeader className="text-center pb-4">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="p-3 bg-blue-100 rounded-full">
              <Zap className="w-8 h-8 text-blue-600 animate-pulse" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">AI Assessment in Progress</h2>
              <p className="text-gray-600">Analyzing your idea with advanced algorithms</p>
            </div>
          </div>
          
          <div className="space-y-3">
            <Progress value={progress} className="h-3" />
            <div className="text-sm text-gray-500">
              {Math.round(progress)}% Complete • Estimated time: {Math.max(0, Math.round((100 - progress) * 0.075))}s remaining
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Current Phase Indicator */}
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <div className="flex items-center gap-3">
              {phases[currentPhase] && (
                <>
                  {(() => {
                    const CurrentPhaseIcon = phases[currentPhase].icon;
                    return <CurrentPhaseIcon className={`w-6 h-6 ${phases[currentPhase].color} animate-pulse`} />;
                  })()}
                  <div className="flex-1">
                    <div className="font-semibold text-gray-900">{phaseName}</div>
                    <div className="text-sm text-gray-600">{phaseDescription}</div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Phase Progress Indicators */}
          <div className="grid grid-cols-5 gap-2">
            {phases.map((phase, index) => {
              const isComplete = index < currentPhase;
              const isCurrent = index === currentPhase;
              const PhaseIcon = phase.icon;
              
              return (
                <div
                  key={index}
                  className={`p-3 rounded-lg text-center transition-all duration-300 ${
                    isComplete 
                      ? 'bg-green-100 border-2 border-green-300' 
                      : isCurrent 
                      ? 'bg-blue-100 border-2 border-blue-300 animate-pulse' 
                      : 'bg-gray-100 border-2 border-gray-200'
                  }`}
                >
                  <PhaseIcon 
                    className={`w-5 h-5 mx-auto mb-1 ${
                      isComplete 
                        ? 'text-green-600' 
                        : isCurrent 
                        ? phase.color 
                        : 'text-gray-400'
                    }`} 
                  />
                  <div className={`text-xs font-medium ${
                    isComplete 
                      ? 'text-green-700' 
                      : isCurrent 
                      ? 'text-blue-700' 
                      : 'text-gray-500'
                  }`}>
                    {phase.name.split(' ')[0]}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Assessment Details Skeleton */}
          <div className="space-y-4">
            <div className="text-sm font-medium text-gray-700 mb-3">Assessment Details:</div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-full" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-8 w-full" />
              </div>
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-16 w-full" />
            </div>
          </div>

          {/* Tips while waiting */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="text-sm font-medium text-gray-700 mb-2">💡 While you wait:</div>
            <div className="text-xs text-gray-600 space-y-1">
              <div>• Our AI analyzes over 50 data points for comprehensive assessment</div>
              <div>• Assessment includes market research, feasibility analysis, and resource planning</div>
              <div>• Results will show detailed scores and actionable recommendations</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}