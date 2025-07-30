import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import { Loader2, Star, CheckCircle, AlertCircle, Brain, Upload, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AssessmentLoadingOverlay } from "./assessment-loading-overlay";

const skillCategories = [
  { value: "ux_designer", label: "UX Designer", description: "User experience design, research, prototyping" },
  { value: "graphic_designer", label: "Graphic Designer", description: "Visual design, typography, color theory" },
  { value: "brand_designer", label: "Brand Designer", description: "Brand identity, visual systems, style guides" },
  { value: "content_writer", label: "Content Writer", description: "Copywriting, content strategy, SEO writing" },
  { value: "social_media_manager", label: "Social Media Manager", description: "Social strategy, community management, analytics" },
  { value: "seo_specialist", label: "SEO Specialist", description: "Technical SEO, keyword research, optimization" },
  { value: "frontend_developer", label: "Frontend Developer", description: "React, TypeScript, responsive design" },
  { value: "backend_developer", label: "Backend Developer", description: "Node.js, databases, API development" },
  { value: "fullstack_developer", label: "Full-Stack Developer", description: "Full-stack web development" },
  { value: "video_creator", label: "Video Creator", description: "Video production, editing, motion graphics" },
  { value: "photographer", label: "Photographer", description: "Photography, photo editing, lighting" },
  { value: "copywriter", label: "Copywriter", description: "Creative writing, brand voice, headlines" },
  { value: "data_analyst", label: "Data Analyst", description: "Data analysis, visualization, statistics" },
  { value: "marketing_strategist", label: "Marketing Strategist", description: "Market analysis, campaign planning, ROI" },
];

const creativeSpecializations = [
  { value: "video_editor", label: "Video Editor", category: "Media Production" },
  { value: "graphic_designer", label: "Graphic Designer", category: "Visual Design" },
  { value: "web_developer", label: "Web Developer", category: "Development" },
  { value: "copywriter", label: "Copywriter", category: "Content Creation" },
  { value: "ui_ux_designer", label: "UI/UX Designer", category: "Design" },
  { value: "motion_graphics_artist", label: "Motion Graphics Artist", category: "Media Production" },
  { value: "social_media_manager", label: "Social Media Manager", category: "Marketing" },
  { value: "content_creator", label: "Content Creator", category: "Content Creation" },
  { value: "seo_specialist", label: "SEO Specialist", category: "Marketing" },
  { value: "brand_strategist", label: "Brand Strategist", category: "Strategy" },
  { value: "photographer", label: "Photographer", category: "Media Production" },
  { value: "audio_engineer", label: "Audio Engineer", category: "Media Production" },
  { value: "3d_artist", label: "3D Artist", category: "Visual Design" },
  { value: "marketing_analyst", label: "Marketing Analyst", category: "Marketing" },
];

const assessmentSchema = z.object({
  creativeSpecialization: z.string().min(1, "Please select your primary creative specialization"),
  experienceDescription: z.string().min(50, "Please provide at least 50 characters describing your experience"),
  workSamples: z.array(z.string().min(1, "Please enter valid links to your work")).optional(),
  preferredSkillCategories: z.array(z.string()).min(1, "Please select at least one skill area you're interested in"),
  uploadedWorkSamples: z.array(z.instanceof(File)).max(3, "Maximum 3 files allowed").optional(),
});

type AssessmentFormData = z.infer<typeof assessmentSchema>;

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

interface SkillAssessmentFormProps {
  onAssessmentComplete: (result: AssessmentResult) => void;
  onSkip?: () => void;
}

export function SkillAssessmentForm({ onAssessmentComplete, onSkip }: SkillAssessmentFormProps) {
  const [isAssessing, setIsAssessing] = useState(false);
  const [workSampleInputs, setWorkSampleInputs] = useState<string[]>([""]);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const { toast } = useToast();

  const form = useForm<AssessmentFormData>({
    resolver: zodResolver(assessmentSchema),
    defaultValues: {
      creativeSpecialization: "",
      experienceDescription: "",
      workSamples: [],
      preferredSkillCategories: [],
      uploadedWorkSamples: [],
    },
  });

  const addWorkSampleInput = () => {
    setWorkSampleInputs([...workSampleInputs, ""]);
  };

  const updateWorkSample = (index: number, value: string) => {
    const updated = [...workSampleInputs];
    updated[index] = value;
    setWorkSampleInputs(updated);
    
    // Update form data
    const validUrls = updated.filter(url => url.trim() !== "");
    form.setValue("workSamples", validUrls);
  };

  const removeWorkSample = (index: number) => {
    const updated = workSampleInputs.filter((_, i) => i !== index);
    setWorkSampleInputs(updated);
    
    const validUrls = updated.filter(url => url.trim() !== "");
    form.setValue("workSamples", validUrls);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (uploadedFiles.length + files.length > 3) {
      toast({
        title: "Too many files",
        description: "You can upload a maximum of 3 work samples.",
        variant: "destructive",
      });
      return;
    }
    
    const newFiles = [...uploadedFiles, ...files];
    setUploadedFiles(newFiles);
    form.setValue("uploadedWorkSamples", newFiles);
  };

  const removeFile = (index: number) => {
    const updated = uploadedFiles.filter((_, i) => i !== index);
    setUploadedFiles(updated);
    form.setValue("uploadedWorkSamples", updated);
  };

  const onSubmit = async (data: AssessmentFormData) => {
    try {
      setIsAssessing(true);
      
      // Prepare assessment request with correct format
      const assessmentData = {
        experienceDescription: data.experienceDescription,
        creativeSpecialization: data.creativeSpecialization,
        workSamples: data.workSamples?.filter(url => url.trim() !== "") || [],
        preferredSkillCategories: data.preferredSkillCategories || [],
        uploadedWorkSamples: uploadedFiles
      };

      console.log("Submitting assessment with data:", assessmentData);
      
      // Call the correct AI assessment endpoint
      const response = await apiRequest("POST", "/api/ai/assess-producer-skills", assessmentData);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP ${response.status}: Assessment request failed`);
      }

      const result = await response.json();
      console.log("Assessment result:", result);
      
      // Validate result structure
      if (!result.overallScore || !result.skillScores) {
        console.error("Invalid assessment result structure:", result);
        throw new Error("Assessment completed but returned invalid data format");
      }
      
      onAssessmentComplete(result);
      
      toast({
        title: "Assessment Complete!",
        description: `Your overall score is ${result.overallScore.toFixed(1)}/10. Check out your detailed breakdown!`,
      });
      
    } catch (error: any) {
      console.error("Assessment error:", error);
      
      // More detailed error messages for better user experience
      let errorMessage = "There was an error processing your skill assessment. Please try again.";
      
      if (error.message?.includes("Experience description is required")) {
        errorMessage = "Please provide a description of your experience (at least 50 characters).";
      } else if (error.message?.includes("network") || error.message?.includes("fetch")) {
        errorMessage = "Network connection issue. Please check your internet and try again.";
      } else if (error.message?.includes("timeout")) {
        errorMessage = "Assessment is taking longer than expected. Please try again.";
      }
      
      toast({
        title: "Assessment Failed", 
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsAssessing(false);
    }
  };

  return (
    <>
      <AssessmentLoadingOverlay isVisible={isAssessing} />
      
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mb-4">
            <Brain className="w-6 h-6 text-white" />
          </div>
          <CardTitle className="text-2xl">AI Skill Assessment</CardTitle>
          <CardDescription>
            Let our AI evaluate your skills and recommend the best opportunities for you.
            This helps us match you with projects that fit your expertise.
          </CardDescription>
        </CardHeader>
      
      <CardContent className="space-y-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            
            {/* Creative Specialization */}
            <FormField
              control={form.control}
              name="creativeSpecialization"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Creative Specialization</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select your primary specialization" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {creativeSpecializations.map((spec) => (
                        <SelectItem key={spec.value} value={spec.value}>
                          <div className="flex flex-col">
                            <span className="font-medium">{spec.label}</span>
                            <span className="text-xs text-gray-500">{spec.category}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Choose the creative specialization that best describes your primary expertise.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* Experience Description */}
            <FormField
              control={form.control}
              name="experienceDescription"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Professional Experience</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Describe your professional experience, skills, and notable projects. Include specific technologies, tools, or techniques you've worked with..."
                      className="min-h-[120px]"
                    />
                  </FormControl>
                  <FormDescription>
                    Be specific about your experience to get the most accurate assessment.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Work Samples */}
            <div className="space-y-4">
              <Label>Portfolio / Work Samples (Optional)</Label>
              <p className="text-sm text-gray-600">
                Share links to showcase your work: portfolios, LinkedIn, Behance, GitHub, Instagram, Dribbble, or any professional profiles. Our AI will analyze the content to better understand your capabilities.
              </p>
              
              {workSampleInputs.map((sample, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    placeholder="https://linkedin.com/in/yourname or https://behance.net/yourportfolio"
                    value={sample}
                    onChange={(e) => updateWorkSample(index, e.target.value)}
                    className="flex-1"
                  />
                  {workSampleInputs.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeWorkSample(index)}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              ))}
              
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addWorkSampleInput}
                className="w-full"
              >
                Add Another Portfolio Link
              </Button>
            </div>

            {/* File Upload for Work Samples */}
            <div className="space-y-4">
              <Label>Upload Work Samples (Max 3 files)</Label>
              <p className="text-sm text-gray-600">
                Upload your best work samples directly. Supported formats: PDF, PNG, JPG, JPEG (Max 10MB each)
              </p>
              
              <div className="flex items-center justify-center w-full">
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <Upload className="w-8 h-8 mb-4 text-gray-500" />
                    <p className="mb-2 text-sm text-gray-500">
                      <span className="font-semibold">Click to upload</span> or drag and drop
                    </p>
                    <p className="text-xs text-gray-500">
                      PDF, PNG, JPG or JPEG (MAX. 10MB each)
                    </p>
                  </div>
                  <input
                    type="file"
                    className="hidden"
                    accept=".pdf,.png,.jpg,.jpeg"
                    multiple
                    onChange={handleFileUpload}
                    disabled={uploadedFiles.length >= 3}
                  />
                </label>
              </div>

              {/* Display uploaded files */}
              {uploadedFiles.length > 0 && (
                <div className="space-y-2">
                  {uploadedFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-md">
                      <span className="text-sm text-gray-700 truncate">{file.name}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile(index)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Preferred Skill Categories */}
            <FormField
              control={form.control}
              name="preferredSkillCategories"
              render={() => (
                <FormItem>
                  <FormLabel>Areas of Interest</FormLabel>
                  <FormDescription>
                    Select the skill areas you're most interested in or have experience with.
                  </FormDescription>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-60 overflow-y-auto">
                    {skillCategories.map((category) => (
                      <FormField
                        key={category.value}
                        control={form.control}
                        name="preferredSkillCategories"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={category.value}
                              className="flex flex-row items-start space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(category.value)}
                                  onCheckedChange={(checked) => {
                                    return checked
                                      ? field.onChange([...field.value, category.value])
                                      : field.onChange(
                                          field.value?.filter(
                                            (value) => value !== category.value
                                          )
                                        )
                                  }}
                                />
                              </FormControl>
                              <div className="space-y-1 leading-none">
                                <FormLabel className="text-sm font-medium">
                                  {category.label}
                                </FormLabel>
                                <p className="text-xs text-gray-500">
                                  {category.description}
                                </p>
                              </div>
                            </FormItem>
                          )
                        }}
                      />
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <Button
                type="submit"
                disabled={isAssessing}
                className="flex-1"
              >
                {isAssessing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Analyzing Skills...
                  </>
                ) : (
                  <>
                    <Brain className="w-4 h-4 mr-2" />
                    Get AI Assessment
                  </>
                )}
              </Button>
              
              {onSkip && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onSkip}
                  disabled={isAssessing}
                >
                  Skip for Now
                </Button>
              )}
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
    </>
  );
}

// Assessment Results Display Component
interface AssessmentResultsProps {
  result: AssessmentResult;
  onContinue: () => void;
}

export function AssessmentResults({ result, onContinue }: AssessmentResultsProps) {
  const getTierLabel = (tier: number) => {
    const labels = {
      1: "Beginner",
      2: "Developing", 
      3: "Competent",
      4: "Advanced",
      5: "Expert"
    };
    return labels[tier as keyof typeof labels] || "Unrated";
  };

  const getTierColor = (tier: number) => {
    const colors = {
      1: "bg-gray-500",
      2: "bg-blue-500",
      3: "bg-green-500", 
      4: "bg-purple-500",
      5: "bg-yellow-500"
    };
    return colors[tier as keyof typeof colors] || "bg-gray-500";
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader className="text-center">
        <div className="mx-auto w-12 h-12 bg-gradient-to-br from-green-500 to-blue-600 rounded-full flex items-center justify-center mb-4">
          <CheckCircle className="w-6 h-6 text-white" />
        </div>
        <CardTitle className="text-2xl">Assessment Results</CardTitle>
        <CardDescription>
          Here's what our AI discovered about your skills and potential
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Overall Score */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2">
            <Star className="w-5 h-5 text-yellow-500 fill-current" />
            <span className="text-3xl font-bold text-gray-900">
              {result.overallScore.toFixed(1)}
            </span>
            <span className="text-lg text-gray-600">/10</span>
          </div>
          <Badge className={`${getTierColor(result.recommendedTier)} text-white`}>
            Tier {result.recommendedTier}: {getTierLabel(result.recommendedTier)}
          </Badge>
        </div>

        {/* AI Feedback */}
        <div className="space-y-3">
          <h3 className="font-semibold text-gray-900">AI Assessment Summary</h3>
          <p className="text-gray-700 leading-relaxed">{result.feedback}</p>
        </div>

        {/* Recommended Categories */}
        {result.recommendedCategories.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-semibold text-gray-900">Best Fit Areas</h3>
            <div className="flex flex-wrap gap-2">
              {result.recommendedCategories.map((category) => {
                const categoryInfo = skillCategories.find(c => c.value === category);
                return (
                  <Badge key={category} variant="secondary">
                    {categoryInfo?.label || category}
                  </Badge>
                );
              })}
            </div>
          </div>
        )}

        {/* Top Skills */}
        {Object.keys(result.skillScores).length > 0 && (
          <div className="space-y-3">
            <h3 className="font-semibold text-gray-900">Skill Breakdown</h3>
            <div className="space-y-2">
              {Object.entries(result.skillScores)
                .sort(([,a], [,b]) => b.score - a.score)
                .slice(0, 5)
                .map(([skill, data]) => {
                  const categoryInfo = skillCategories.find(c => c.value === skill);
                  return (
                    <div key={skill} className="flex items-center justify-between">
                      <span className="text-sm font-medium">
                        {categoryInfo?.label || skill}
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-blue-500 rounded-full transition-all"
                            style={{ width: `${(data.score / 10) * 100}%` }}
                          />
                        </div>
                        <span className="text-sm text-gray-600 min-w-[2rem]">
                          {data.score.toFixed(1)}
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* Next Steps */}
        {result.nextSteps.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-semibold text-gray-900">Recommended Next Steps</h3>
            <ul className="space-y-2">
              {result.nextSteps.map((step, index) => (
                <li key={index} className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-gray-700">{step}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <Button onClick={onContinue} className="w-full">
          Continue to Account Setup
        </Button>
      </CardContent>
    </Card>
  );
}