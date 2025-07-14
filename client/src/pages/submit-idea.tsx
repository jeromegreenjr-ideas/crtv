import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Lightbulb, Zap, AlertCircle, CheckCircle } from "lucide-react";

const ideaSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  targetAudience: z.string().optional(),
  budget: z.string().optional(),
});

type IdeaFormData = z.infer<typeof ideaSchema>;

export default function SubmitIdea() {
  const [assessment, setAssessment] = useState<any>(null);
  const [isAssessing, setIsAssessing] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<IdeaFormData>({
    resolver: zodResolver(ideaSchema),
    defaultValues: {
      title: "",
      description: "",
      targetAudience: "",
      budget: "",
    },
  });

  const assessIdeaMutation = useMutation({
    mutationFn: async (data: IdeaFormData) => {
      const response = await apiRequest("POST", "/api/ai/assess-idea", data);
      return response.json();
    },
    onSuccess: (data) => {
      setAssessment(data);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to assess idea. Please try again.",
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
      toast({
        title: "Success",
        description: "Project created successfully!",
      });
      form.reset();
      setAssessment(null);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create project. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleAssess = async (data: IdeaFormData) => {
    setIsAssessing(true);
    await assessIdeaMutation.mutateAsync(data);
    setIsAssessing(false);
  };

  const handleSubmit = (data: IdeaFormData) => {
    if (assessment) {
      createProjectMutation.mutate({
        title: data.title,
        description: data.description,
        status: "ideas",
        priority: assessment.overallScore >= 7 ? "high" : assessment.overallScore >= 5 ? "medium" : "low",
        brief: assessment.feedback,
        objectives: assessment.recommendations,
        tags: data.targetAudience ? [data.targetAudience] : [],
      });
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
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Submit Your Idea</h1>
        <p className="text-gray-600">Share your concept and get AI-powered feedback before creating a project.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Idea Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Lightbulb className="h-5 w-5 mr-2" />
              Idea Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(handleAssess)} className="space-y-4">
              <div>
                <Label htmlFor="title">Idea Title *</Label>
                <Input
                  id="title"
                  {...form.register("title")}
                  placeholder="Enter your idea title"
                />
                {form.formState.errors.title && (
                  <p className="text-sm text-red-600 mt-1">{form.formState.errors.title.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  {...form.register("description")}
                  placeholder="Describe your idea in detail"
                  rows={4}
                />
                {form.formState.errors.description && (
                  <p className="text-sm text-red-600 mt-1">{form.formState.errors.description.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="targetAudience">Target Audience</Label>
                <Input
                  id="targetAudience"
                  {...form.register("targetAudience")}
                  placeholder="Who is this idea for?"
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
                className="w-full bg-primary hover:bg-primary/90"
              >
                {isAssessing ? (
                  <>
                    <Zap className="h-4 w-4 mr-2 animate-spin" />
                    Assessing Idea...
                  </>
                ) : (
                  <>
                    <Zap className="h-4 w-4 mr-2" />
                    Assess Idea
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
                <CheckCircle className="h-5 w-5 mr-2" />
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

              {/* Risks */}
              {assessment.risks?.length > 0 && (
                <div>
                  <h4 className="font-medium text-gray-900 mb-2 flex items-center">
                    <AlertCircle className="h-4 w-4 mr-1 text-yellow-600" />
                    Potential Risks
                  </h4>
                  <ul className="text-sm text-gray-700 space-y-1">
                    {assessment.risks.map((risk: string, index: number) => (
                      <li key={index} className="flex items-start">
                        <span className="text-yellow-600 mr-2">•</span>
                        {risk}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Create Project Button */}
              <Button
                onClick={form.handleSubmit(handleSubmit)}
                disabled={createProjectMutation.isPending}
                className="w-full bg-green-600 hover:bg-green-700"
              >
                {createProjectMutation.isPending ? "Creating Project..." : "Create Project"}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
