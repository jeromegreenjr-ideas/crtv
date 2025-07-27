import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Lightbulb, Target, Zap, AlertCircle, CheckCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

const submissionSchema = z.object({
  type: z.enum(["idea", "objective"]),
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  targetAudience: z.string().optional(),
  budget: z.string().optional(),
  expectedOutcome: z.string().optional(),
});

type SubmissionFormData = z.infer<typeof submissionSchema>;

interface IdeaSubmissionStepProps {
  onSubmissionComplete: (data: any) => void;
}

export function IdeaSubmissionStep({ onSubmissionComplete }: IdeaSubmissionStepProps) {
  const [selectedType, setSelectedType] = useState<"idea" | "objective">("idea");
  const [assessment, setAssessment] = useState<any>(null);
  const [isAssessing, setIsAssessing] = useState(false);

  const form = useForm<SubmissionFormData>({
    resolver: zodResolver(submissionSchema),
    defaultValues: {
      type: "idea",
      title: "",
      description: "",
      targetAudience: "",
      budget: "",
      expectedOutcome: "",
    },
  });

  const handleAssess = async (data: SubmissionFormData) => {
    setIsAssessing(true);
    try {
      // First get AI assessment
      const assessmentResponse = await apiRequest("POST", "/api/ai/assess-idea", {
        ...data,
        type: selectedType,
      });
      const assessment = await assessmentResponse.json();
      setAssessment(assessment);
      
      // Then submit to stakeholder endpoint for automatic organization
      const submissionResponse = await apiRequest("POST", "/api/stakeholder/submit", {
        ...data,
        type: selectedType,
        assessment,
      });
      const result = await submissionResponse.json();
      
      // Show success message with phase information
      const message = `Your ${selectedType} has been organized into ${result.phase} phase with ${result.tasksCreated} tasks created.`;
      
      onSubmissionComplete({ 
        ...data, 
        type: selectedType, 
        assessment, 
        project: result.project,
        message 
      });
    } catch (error) {
      console.error("Failed to assess and submit:", error);
    } finally {
      setIsAssessing(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 7) return "text-green-600";
    if (score >= 5) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreBadgeColor = (score: number) => {
    if (score >= 7) return "bg-green-100 text-green-800";
    if (score >= 5) return "bg-yellow-100 text-yellow-800";
    return "bg-red-100 text-red-800";
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="text-center mb-4 sm:mb-6">
        <h2 className="text-lg sm:text-xl font-semibold mb-2">Share Your Vision</h2>
        <p className="text-sm sm:text-base text-gray-600 px-2">
          Help us understand what you want to bring to life. The system will automatically organize your submission into structured project phases (design, development, deployment) with organized tasks and checkpoints.
        </p>
      </div>

      {/* Type Selection */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <Card 
          className={`cursor-pointer transition-all hover:shadow-md min-h-fit ${
            selectedType === "idea" ? "ring-2 ring-blue-500 bg-blue-50" : ""
          }`}
          onClick={() => {
            setSelectedType("idea");
            form.setValue("type", "idea");
          }}
        >
          <CardHeader className="pb-2 sm:pb-3">
            <CardTitle className="flex items-center text-base sm:text-lg">
              <Lightbulb className="h-5 w-5 mr-2 text-yellow-600 flex-shrink-0" />
              Idea
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-4">
            <p className="text-sm text-gray-600 mb-2">
              A creative concept or solution that needs development, validation, and execution.
            </p>
            <ul className="text-xs text-gray-500 space-y-1">
              <li className="flex items-start">
                <span className="mr-1">•</span>
                <span>Requires exploration and refinement</span>
              </li>
              <li className="flex items-start">
                <span className="mr-1">•</span>
                <span>May need market validation</span>
              </li>
              <li className="flex items-start">
                <span className="mr-1">•</span>
                <span>Creative and innovative focus</span>
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card 
          className={`cursor-pointer transition-all hover:shadow-md min-h-fit ${
            selectedType === "objective" ? "ring-2 ring-blue-500 bg-blue-50" : ""
          }`}
          onClick={() => {
            setSelectedType("objective");
            form.setValue("type", "objective");
          }}
        >
          <CardHeader className="pb-2 sm:pb-3">
            <CardTitle className="flex items-center text-base sm:text-lg">
              <Target className="h-5 w-5 mr-2 text-blue-600 flex-shrink-0" />
              Objective
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-4">
            <p className="text-sm text-gray-600 mb-2">
              A specific goal or outcome that needs to be achieved through structured execution.
            </p>
            <ul className="text-xs text-gray-500 space-y-1">
              <li className="flex items-start">
                <span className="mr-1">•</span>
                <span>Clear, measurable outcome</span>
              </li>
              <li className="flex items-start">
                <span className="mr-1">•</span>
                <span>Defined success criteria</span>
              </li>
              <li className="flex items-start">
                <span className="mr-1">•</span>
                <span>Strategic and goal-oriented</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Submission Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            {selectedType === "idea" ? (
              <>
                <Lightbulb className="h-5 w-5 mr-2" />
                {selectedType === "idea" ? "Idea" : "Objective"} Details
              </>
            ) : (
              <>
                <Target className="h-5 w-5 mr-2" />
                {selectedType === "objective" ? "Objective" : "Idea"} Details
              </>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(handleAssess)} className="space-y-4">
            <div>
              <Label htmlFor="title">
                {selectedType === "idea" ? "Idea" : "Objective"} Title *
              </Label>
              <Input
                id="title"
                {...form.register("title")}
                placeholder={
                  selectedType === "idea" 
                    ? "Enter your idea title" 
                    : "Enter your objective title"
                }
              />
              {form.formState.errors.title && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.title.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="description">
                {selectedType === "idea" ? "Idea" : "Objective"} Description *
              </Label>
              <Textarea
                id="description"
                {...form.register("description")}
                placeholder={
                  selectedType === "idea" 
                    ? "Describe your idea in detail. What problem does it solve? How does it work?" 
                    : "Describe your objective. What specific outcome are you trying to achieve?"
                }
                rows={4}
              />
              {form.formState.errors.description && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.description.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="targetAudience">
                {selectedType === "idea" ? "Target Audience" : "Stakeholders"}
              </Label>
              <Input
                id="targetAudience"
                {...form.register("targetAudience")}
                placeholder={
                  selectedType === "idea" 
                    ? "Who is this idea for?" 
                    : "Who are the key stakeholders for this objective?"
                }
              />
            </div>

            <div>
              <Label htmlFor="expectedOutcome">
                {selectedType === "idea" ? "Expected Impact" : "Success Criteria"}
              </Label>
              <Textarea
                id="expectedOutcome"
                {...form.register("expectedOutcome")}
                placeholder={
                  selectedType === "idea" 
                    ? "What impact do you expect this idea to have?" 
                    : "How will you measure success for this objective?"
                }
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="budget">Budget Range</Label>
              <Input
                id="budget"
                {...form.register("budget")}
                placeholder="e.g., $10,000 - $50,000"
              />
            </div>

            <Button
              type="submit"
              disabled={isAssessing}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              {isAssessing ? (
                <>
                  <Zap className="h-4 w-4 mr-2 animate-spin" />
                  Assessing {selectedType === "idea" ? "Idea" : "Objective"}...
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4 mr-2" />
                  Assess {selectedType === "idea" ? "Idea" : "Objective"}
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Assessment Results */}
      {assessment && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <CheckCircle className="h-5 w-5 mr-2 text-green-600" />
              AI Assessment Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Overall Score */}
            <div className="text-center">
              <div className={`text-3xl font-bold ${getScoreColor(assessment.overallScore)}`}>
                {assessment.overallScore}/10
              </div>
              <p className="text-sm text-gray-600">Overall Score</p>
            </div>

            {/* Individual Scores */}
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <Badge className={getScoreBadgeColor(assessment.qualityScore)}>
                  {assessment.qualityScore}/10
                </Badge>
                <p className="text-xs text-gray-600 mt-1">Quality</p>
              </div>
              <div className="text-center">
                <Badge className={getScoreBadgeColor(assessment.feasibilityScore)}>
                  {assessment.feasibilityScore}/10
                </Badge>
                <p className="text-xs text-gray-600 mt-1">Feasibility</p>
              </div>
              <div className="text-center">
                <Badge className={getScoreBadgeColor(assessment.innovationScore)}>
                  {assessment.innovationScore}/10
                </Badge>
                <p className="text-xs text-gray-600 mt-1">Innovation</p>
              </div>
              <div className="text-center">
                <Badge className={getScoreBadgeColor(assessment.marketPotential)}>
                  {assessment.marketPotential}/10
                </Badge>
                <p className="text-xs text-gray-600 mt-1">Market Potential</p>
              </div>
            </div>

            {/* Feedback */}
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Feedback</h4>
              <p className="text-sm text-gray-700">{assessment.feedback}</p>
            </div>

            {/* Recommendations */}
            {assessment.recommendations?.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Recommendations</h4>
                <ul className="text-sm text-gray-700 space-y-1">
                  {assessment.recommendations.map((rec: string, index: number) => (
                    <li key={index} className="flex items-start">
                      <span className="text-green-600 mr-2">•</span>
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Next Steps */}
            {assessment.nextSteps?.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Next Steps</h4>
                <ul className="text-sm text-gray-700 space-y-1">
                  {assessment.nextSteps.map((step: string, index: number) => (
                    <li key={index} className="flex items-start">
                      <span className="text-blue-600 mr-2">•</span>
                      {step}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}