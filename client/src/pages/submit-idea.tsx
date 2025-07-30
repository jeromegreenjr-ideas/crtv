import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { AccountCreationModal } from "@/components/auth/account-creation-modal";
import { IdeaAssessmentOverlay } from "@/components/stakeholder/idea-assessment-overlay-v2";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Lightbulb, Target, Zap, AlertCircle, CheckCircle } from "lucide-react";

const submissionSchema = z.object({
  type: z.enum(["idea", "objective"]),
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  targetAudience: z.string().optional(),
  budget: z.string().optional(),
  expectedOutcome: z.string().optional(),
  email: z.string().email("Please enter a valid email").optional(),
});

type SubmissionFormData = z.infer<typeof submissionSchema>;

export default function SubmitIdea() {
  const [selectedType, setSelectedType] = useState<"idea" | "objective">("idea");
  const [assessment, setAssessment] = useState<any>(null);
  const [isAssessing, setIsAssessing] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<any>(null);
  const [submitterEmail, setSubmitterEmail] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Get current user data
  const { data: user } = useQuery<any>({
    queryKey: ["/api/auth/user"],
  });

  const form = useForm<SubmissionFormData>({
    resolver: zodResolver(submissionSchema),
    defaultValues: {
      type: "idea",
      title: "",
      description: "",
      targetAudience: "",
      budget: "",
      expectedOutcome: "",
      email: "",
    },
  });

  const handleSubmit = async (data: SubmissionFormData) => {
    setIsAssessing(true);
    try {
      // The assessment will be handled by the overlay component
      // Just set the form data for the overlay to use
      setSubmitterEmail(data.email || "");
    } catch (error) {
      console.error("Error starting assessment:", error);
      setIsAssessing(false);
      toast({
        title: "Error",
        description: "Failed to start idea assessment",
        variant: "destructive",
      });
    }
  };

  const handleAssessmentComplete = async (assessment: any) => {
    try {
      setAssessment(assessment);
      setIsAssessing(false);
      
      // Get current form data
      const formData = form.getValues();
      
      // Choose submission endpoint based on authentication
      const submissionData = {
        ...formData,
        type: selectedType,
        assessment,
      };

      let submissionResponse;
      if (user) {
        // Authenticated user - use stakeholder endpoint
        submissionResponse = await apiRequest("POST", "/api/stakeholder/submit", submissionData);
      } else {
        // Anonymous user - use anonymous endpoint (requires email)
        if (!formData.email) {
          throw new Error("Email is required for anonymous submissions");
        }
        submissionResponse = await apiRequest("POST", "/api/anonymous/submit", submissionData);
      }
      
      if (!submissionResponse.ok) {
        const errorData = await submissionResponse.json();
        throw new Error(errorData.message || "Failed to submit idea");
      }
      
      const result = await submissionResponse.json();
      
      if (result.requiresAccount) {
        // Anonymous submission - check if assessment passes threshold before showing account modal
        if (assessment.passesThreshold) {
          setSubmissionResult(result);
          setSubmitterEmail(result.submitterEmail);
          setShowAccountModal(true);
          toast({
            title: "Great Idea! Account Required",
            description: "Your idea passed our assessment! Create an account to proceed with project development.",
          });
        } else {
          toast({
            title: "Needs Improvement",
            description: "Your idea needs some refinement before we can proceed. Please review the assessment feedback and resubmit.",
            variant: "destructive",
          });
        }
      } else {
        // Authenticated submission - show success with phase information
        toast({
          title: "Success!",
          description: `Your ${selectedType} has been organized into ${result.projectsCreated} project phases with ${result.totalTasks} tasks created.`,
        });
        queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
        queryClient.invalidateQueries({ queryKey: ["/api/ideas/my-ideas"] });
      }
      
      form.reset();
      setAssessment(null);
    } catch (error) {
      console.error("Submission error:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to submit. Please try again.",
        variant: "destructive",
      });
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
    <div className="p-6 max-w-6xl mx-auto">
      {/* Stakeholder Idea Assessment Loading Overlay */}
      {isAssessing && (
        <IdeaAssessmentOverlay
          isVisible={isAssessing}
          ideaData={{
            title: form.getValues("title"),
            description: form.getValues("description"),
            type: selectedType,
            targetAudience: form.getValues("targetAudience"),
            budget: form.getValues("budget"),
            expectedOutcome: form.getValues("expectedOutcome"),
            email: form.getValues("email")
          }}
          onComplete={handleAssessmentComplete}
          onCancel={() => setIsAssessing(false)}
        />
      )}

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Submit Your Vision</h1>
        <p className="text-gray-600">
          Share your idea or objective and get it automatically organized into structured project phases 
          with AI-powered assessment and task generation.
        </p>
      </div>

      {/* User role check */}
      {user && user.role !== 'stakeholder' && (
        <Alert className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            You are currently logged in as a <strong>{user.role}</strong>. 
            Only stakeholders can submit ideas and objectives. Please switch to a stakeholder account to submit.
          </AlertDescription>
        </Alert>
      )}

      <div className="space-y-6">
        {/* Type Selection */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <Card 
            className={`cursor-pointer transition-all hover:shadow-md ${
              selectedType === "idea" ? "ring-2 ring-blue-500 bg-blue-50" : ""
            }`}
            onClick={() => {
              setSelectedType("idea");
              form.setValue("type", "idea");
            }}
          >
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-lg">
                <Lightbulb className="h-5 w-5 mr-2 text-yellow-600" />
                Idea
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                A creative concept or solution that needs development, validation, and execution.
              </p>
              <ul className="text-xs text-gray-500 mt-2 space-y-1">
                <li>• Requires exploration and refinement</li>
                <li>• May need market validation</li>
                <li>• Creative and innovative focus</li>
              </ul>
            </CardContent>
          </Card>

          <Card 
            className={`cursor-pointer transition-all hover:shadow-md ${
              selectedType === "objective" ? "ring-2 ring-blue-500 bg-blue-50" : ""
            }`}
            onClick={() => {
              setSelectedType("objective");
              form.setValue("type", "objective");
            }}
          >
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-lg">
                <Target className="h-5 w-5 mr-2 text-blue-600" />
                Objective
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                A specific goal or outcome that needs to be achieved through structured execution.
              </p>
              <ul className="text-xs text-gray-500 mt-2 space-y-1">
                <li>• Clear, measurable outcome</li>
                <li>• Defined success criteria</li>
                <li>• Strategic and goal-oriented</li>
              </ul>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Submission Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                {selectedType === "idea" ? (
                  <>
                    <Lightbulb className="h-5 w-5 mr-2" />
                    Idea Details
                  </>
                ) : (
                  <>
                    <Target className="h-5 w-5 mr-2" />
                    Objective Details
                  </>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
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
                        : "Describe your objective. What needs to be accomplished? What are the success criteria?"
                    }
                    rows={4}
                  />
                  {form.formState.errors.description && (
                    <p className="text-sm text-red-600 mt-1">{form.formState.errors.description.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="targetAudience">Target Audience (Optional)</Label>
                  <Input
                    id="targetAudience"
                    {...form.register("targetAudience")}
                    placeholder="Who is this for? (e.g., young professionals, small businesses)"
                  />
                </div>

                <div>
                  <Label htmlFor="budget">Budget Range (Optional)</Label>
                  <Input
                    id="budget"
                    {...form.register("budget")}
                    placeholder="e.g., $5,000 - $10,000 or 'Small Budget'"
                  />
                </div>

                <div>
                  <Label htmlFor="expectedOutcome">Expected Outcome (Optional)</Label>
                  <Textarea
                    id="expectedOutcome"
                    {...form.register("expectedOutcome")}
                    placeholder="What do you hope to achieve? What does success look like?"
                    rows={3}
                  />
                </div>

                {!user && (
                  <div>
                    <Label htmlFor="email">Email Address *</Label>
                    <Input
                      id="email"
                      type="email"
                      {...form.register("email")}
                      placeholder="your.email@example.com"
                    />
                    {form.formState.errors.email && (
                      <p className="text-sm text-red-600 mt-1">{form.formState.errors.email.message}</p>
                    )}
                    <p className="text-xs text-gray-500 mt-1">
                      Required for anonymous submissions. Create an account after submitting to track progress.
                    </p>
                  </div>
                )}

                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={isAssessing || (user && user.role !== 'stakeholder')}
                >
                  {isAssessing ? (
                    <>
                      <Zap className="h-4 w-4 mr-2 animate-spin" />
                      Analyzing & Creating Project...
                    </>
                  ) : user && user.role !== 'stakeholder' ? (
                    "Only Stakeholders Can Submit"
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Submit & Create Project
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* AI Assessment Results */}
          {assessment && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Zap className="h-5 w-5 mr-2" />
                  AI Assessment
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Overall Score */}
                <div className="text-center">
                  <div className="text-3xl font-bold mb-2">
                    <span className={getScoreColor(assessment.overallScore)}>
                      {assessment.overallScore}/10
                    </span>
                  </div>
                  <Badge className={getScoreBadgeColor(assessment.overallScore)}>
                    {assessment.overallScore >= 7 ? "High Potential" : 
                     assessment.overallScore >= 5 ? "Moderate Potential" : "Needs Development"}
                  </Badge>
                </div>

                {/* Detailed Scores */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Quality</span>
                    <span className={`font-semibold ${getScoreColor(assessment.qualityScore)}`}>
                      {assessment.qualityScore}/10
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Feasibility</span>
                    <span className={`font-semibold ${getScoreColor(assessment.feasibilityScore)}`}>
                      {assessment.feasibilityScore}/10
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Innovation</span>
                    <span className={`font-semibold ${getScoreColor(assessment.innovationScore)}`}>
                      {assessment.innovationScore}/10
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Market Potential</span>
                    <span className={`font-semibold ${getScoreColor(assessment.marketPotential)}`}>
                      {assessment.marketPotential}/10
                    </span>
                  </div>
                </div>

                {/* Feedback */}
                {assessment.feedback && (
                  <div>
                    <h4 className="font-semibold mb-2">Feedback</h4>
                    <p className="text-sm text-gray-600">{assessment.feedback}</p>
                  </div>
                )}

                {/* Recommendations */}
                {assessment.recommendations && assessment.recommendations.length > 0 && (
                  <div>
                    <h4 className="font-semibold mb-2">Recommendations</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      {assessment.recommendations.map((rec: string, index: number) => (
                        <li key={index} className="flex items-start">
                          <CheckCircle className="h-4 w-4 mr-2 mt-0.5 text-green-500 flex-shrink-0" />
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Risks */}
                {assessment.risks && assessment.risks.length > 0 && (
                  <div>
                    <h4 className="font-semibold mb-2">Potential Risks</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      {assessment.risks.map((risk: string, index: number) => (
                        <li key={index} className="flex items-start">
                          <AlertCircle className="h-4 w-4 mr-2 mt-0.5 text-yellow-500 flex-shrink-0" />
                          {risk}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Suggested Phase */}
                {assessment.suggestedPhase && (
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <h4 className="font-semibold mb-1">Suggested Starting Phase</h4>
                    <p className="text-sm text-blue-700 capitalize">
                      {assessment.suggestedPhase.replace('_', ' ')}
                    </p>
                  </div>
                )}

                {/* Pricing Breakdown - Only visible to stakeholders */}
                {user && user.role === 'stakeholder' && assessment.pricingBreakdown && (
                  <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                    <h4 className="font-semibold mb-3 text-green-800">Project Investment Breakdown</h4>
                    
                    {/* Setup Fee */}
                    <div className="mb-4 p-3 bg-white rounded border">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">Setup Fee</span>
                        <span className="font-bold text-green-700">${assessment.pricingBreakdown.setupFee.toLocaleString()}</span>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">Due upon project initiation</p>
                    </div>

                    {/* Phase Breakdown */}
                    <div className="space-y-3 mb-4">
                      {Object.entries(assessment.pricingBreakdown).map(([key, phase]: [string, any]) => {
                        if (key.startsWith('phase') && phase.phaseName) {
                          return (
                            <div key={key} className="p-3 bg-white rounded border">
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <h5 className="font-medium text-sm">{phase.phaseName}</h5>
                                  <p className="text-xs text-gray-600">{phase.estimatedHours}h • {phase.checkpointCount} checkpoints</p>
                                </div>
                                <span className="font-bold text-green-700">${phase.totalPhasePrice.toLocaleString()}</span>
                              </div>
                              <div className="text-xs text-gray-600">
                                ${phase.pricePerCheckpoint.toLocaleString()} per checkpoint
                              </div>
                            </div>
                          );
                        }
                        return null;
                      })}
                    </div>

                    {/* Total */}
                    <div className="border-t pt-3">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-semibold">Total Project Investment</span>
                        <span className="font-bold text-xl text-green-700">${assessment.pricingBreakdown.totalProjectCost.toLocaleString()}</span>
                      </div>
                      <p className="text-xs text-gray-600">{assessment.pricingBreakdown.paymentStructure}</p>
                    </div>
                  </div>
                )}

                {/* Assessment Threshold Status */}
                {assessment.passesThreshold !== undefined && (
                  <div className={`p-3 rounded-lg ${assessment.passesThreshold ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'}`}>
                    <h4 className={`font-semibold mb-1 ${assessment.passesThreshold ? 'text-green-800' : 'text-yellow-800'}`}>
                      {assessment.passesThreshold ? 'Ready for Development' : 'Needs Refinement'}
                    </h4>
                    <p className={`text-sm ${assessment.passesThreshold ? 'text-green-700' : 'text-yellow-700'}`}>
                      {assessment.passesThreshold 
                        ? 'Your idea meets our quality standards and is ready to move forward with project development.'
                        : 'Please review the feedback and recommendations above before resubmitting your idea.'
                      }
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Account Creation Modal */}
      <AccountCreationModal 
        isOpen={showAccountModal}
        onClose={() => setShowAccountModal(false)}
        submitterEmail={submitterEmail}
        ideaTitle={submissionResult?.ideaObjective?.title}
      />
    </div>
  );
}