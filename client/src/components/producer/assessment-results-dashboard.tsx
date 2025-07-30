import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Trophy, 
  Star, 
  Target, 
  TrendingUp, 
  BookOpen, 
  Lightbulb,
  ArrowRight,
  CheckCircle,
  Clock,
  AlertCircle
} from "lucide-react";

interface AssessmentResultsProps {
  assessmentData?: {
    overallScore: number;
    recommendedTier: number;
    recommendedCategories: string[];
    skillScores: Record<string, number>;
    creativeSpecialization: string;
    confidence: number;
    feedback: string;
    strengths: string[];
    improvements: string[];
    nextTierRequirements?: string[];
  };
  currentProjects?: any[];
}

export function AssessmentResultsDashboard({ assessmentData, currentProjects = [] }: AssessmentResultsProps) {
  // Get tier information
  const getTierInfo = (tier: number) => {
    const tiers = {
      1: { 
        label: "Beginner", 
        color: "bg-gray-100 text-gray-800", 
        icon: Target,
        description: "Starting your creative journey",
        nextLevel: "Developing",
        requirements: [
          "Complete 2-3 small projects",
          "Build a basic portfolio",
          "Learn fundamental tools and techniques"
        ]
      },
      2: { 
        label: "Developing", 
        color: "bg-blue-100 text-blue-800", 
        icon: TrendingUp,
        description: "Building foundational skills",
        nextLevel: "Competent",
        requirements: [
          "Complete 5+ projects with feedback",
          "Demonstrate consistent quality",
          "Expand technical skill set"
        ]
      },
      3: { 
        label: "Competent", 
        color: "bg-green-100 text-green-800", 
        icon: CheckCircle,
        description: "Reliable and skilled creative",
        nextLevel: "Advanced",
        requirements: [
          "Lead complex projects",
          "Mentor junior creatives",
          "Innovate within your specialization"
        ]
      },
      4: { 
        label: "Advanced", 
        color: "bg-purple-100 text-purple-800", 
        icon: Star,
        description: "Highly skilled professional",
        nextLevel: "Expert",
        requirements: [
          "Lead major initiatives",
          "Develop new methodologies",
          "Build industry recognition"
        ]
      },
      5: { 
        label: "Expert", 
        color: "bg-yellow-100 text-yellow-800", 
        icon: Trophy,
        description: "Industry leader and innovator",
        nextLevel: "Master",
        requirements: [
          "Thought leadership",
          "Industry speaking/teaching",
          "Revolutionary contributions"
        ]
      }
    };
    return tiers[tier as keyof typeof tiers] || tiers[3];
  };

  const currentTier = getTierInfo(assessmentData?.recommendedTier || 3);
  const IconComponent = currentTier.icon;
  
  // Calculate next tier progress based on current projects
  const calculateTierProgress = () => {
    if (!assessmentData) return 0;
    
    const baseScore = assessmentData.overallScore;
    const projectBonus = Math.min(currentProjects.length * 5, 20); // Max 20% bonus from projects
    const totalScore = baseScore + projectBonus;
    
    // Calculate progress toward next tier (each tier needs roughly 2 points higher)
    const currentTierMin = (assessmentData.recommendedTier - 1) * 2;
    const nextTierMin = assessmentData.recommendedTier * 2;
    const progress = Math.min(((totalScore - currentTierMin) / (nextTierMin - currentTierMin)) * 100, 100);
    
    return Math.round(progress);
  };

  const tierProgress = calculateTierProgress();

  // Get personalized suggestions based on current tier and specialization
  const getPersonalizedSuggestions = () => {
    if (!assessmentData) return [];
    
    const baseSuggestions = [
      {
        title: "Complete Active Projects",
        description: "Focus on delivering high-quality work on your current assignments",
        type: "immediate",
        icon: Clock
      },
      {
        title: "Build Portfolio Presence", 
        description: "Update your portfolio with recent work and case studies",
        type: "ongoing",
        icon: Star
      },
      {
        title: "Expand Skill Set",
        description: `Learn advanced ${assessmentData.creativeSpecialization?.replace(/_/g, ' ')} techniques`,
        type: "development",
        icon: BookOpen
      },
      {
        title: "Seek Feedback",
        description: "Request detailed feedback on completed projects to improve",
        type: "growth",
        icon: Lightbulb
      }
    ];

    // Add tier-specific suggestions
    if (assessmentData.recommendedTier < 3) {
      baseSuggestions.unshift({
        title: "Master the Fundamentals",
        description: "Focus on building strong foundational skills in your specialization",
        type: "foundation",
        icon: Target
      });
    } else if (assessmentData.recommendedTier >= 4) {
      baseSuggestions.push({
        title: "Mentor Others",
        description: "Share your expertise by mentoring junior creatives",
        type: "leadership",
        icon: TrendingUp
      });
    }

    return baseSuggestions;
  };

  const suggestions = getPersonalizedSuggestions();

  if (!assessmentData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-gray-500" />
            Assessment Results
          </CardTitle>
          <CardDescription>
            Complete your skill assessment to see detailed results and recommendations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" className="w-full">
            Take Assessment
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Current Tier Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
              <IconComponent className="w-5 h-5 text-white" />
            </div>
            <div>
              <span>Current Level: </span>
              <Badge className={currentTier.color}>
                {currentTier.label}
              </Badge>
            </div>
          </CardTitle>
          <CardDescription>{currentTier.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Overall Score */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-700">
                {assessmentData.overallScore.toFixed(1)}
              </div>
              <div className="text-sm text-blue-600">Overall Score</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-700">
                {(assessmentData.confidence * 100).toFixed(0)}%
              </div>
              <div className="text-sm text-green-600">Confidence</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-700">
                {currentProjects.length}
              </div>
              <div className="text-sm text-purple-600">Active Projects</div>
            </div>
          </div>

          {/* Progress to Next Tier */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Progress to {currentTier.nextLevel}</span>
              <span>{tierProgress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                style={{ width: `${tierProgress}%` }}
              ></div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Skill Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Skill Assessment Details</CardTitle>
          <CardDescription>
            Your performance across different creative areas
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Specialization */}
          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="font-medium text-yellow-800">Primary Specialization</div>
            <div className="text-yellow-700 capitalize">
              {assessmentData.creativeSpecialization?.replace(/_/g, ' ') || 'General Creative'}
            </div>
          </div>

          {/* Strengths */}
          {assessmentData.strengths && assessmentData.strengths.length > 0 && (
            <div>
              <h4 className="font-medium text-green-800 mb-2">Your Strengths</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {assessmentData.strengths.map((strength, index) => (
                  <div key={index} className="flex items-center gap-2 text-sm text-green-700">
                    <CheckCircle className="w-4 h-4" />
                    <span>{strength}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Areas for Improvement */}
          {assessmentData.improvements && assessmentData.improvements.length > 0 && (
            <div>
              <h4 className="font-medium text-orange-800 mb-2">Growth Opportunities</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {assessmentData.improvements.map((improvement, index) => (
                  <div key={index} className="flex items-center gap-2 text-sm text-orange-700">
                    <Target className="w-4 h-4" />
                    <span>{improvement}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tier Progression Suggestions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Advancement Suggestions
          </CardTitle>
          <CardDescription>
            Personalized recommendations to reach the next level
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {suggestions.map((suggestion, index) => {
            const SuggestionIcon = suggestion.icon;
            return (
              <div key={index} className="flex items-start gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <SuggestionIcon className="w-4 h-4 text-blue-600" />
                </div>
                <div className="flex-1">
                  <div className="font-medium">{suggestion.title}</div>
                  <div className="text-sm text-gray-600">{suggestion.description}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Next Tier Requirements */}
      <Card>
        <CardHeader>
          <CardTitle>Next Level Requirements</CardTitle>
          <CardDescription>
            What you need to achieve {currentTier.nextLevel} level
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {currentTier.requirements.map((requirement, index) => (
              <div key={index} className="flex items-center gap-3">
                <div className="w-6 h-6 border-2 border-gray-300 rounded-full flex items-center justify-center">
                  <span className="text-xs text-gray-600">{index + 1}</span>
                </div>
                <span className="text-gray-700">{requirement}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}