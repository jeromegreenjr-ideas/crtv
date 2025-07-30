import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { ProducerOnboarding } from "../producer/producer-onboarding";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Upload, User, Briefcase, Link as LinkIcon, Star, Trophy, Target } from "lucide-react";

interface AccountCreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  submitterEmail?: string;
  ideaTitle?: string;
  role?: "stakeholder" | "producer";
  producerSubRole?: "director" | "project_manager" | "producer" | "hr" | null;
  ideaObjectiveId?: number | null;
  assessmentData?: any;
}

const producerTypes = [
  { value: "ux_designer", label: "UX Designer" },
  { value: "graphic_designer", label: "Graphic Designer" },
  { value: "brand_designer", label: "Brand Designer" },
  { value: "content_writer", label: "Content Writer" },
  { value: "social_media_manager", label: "Social Media Manager" },
  { value: "seo_specialist", label: "SEO Specialist" },
  { value: "frontend_developer", label: "Frontend Developer" },
  { value: "backend_developer", label: "Backend Developer" },
  { value: "fullstack_developer", label: "Fullstack Developer" },
  { value: "video_creator", label: "Video Creator" },
  { value: "photographer", label: "Photographer" },
  { value: "copywriter", label: "Copywriter" },
  { value: "data_analyst", label: "Data Analyst" },
  { value: "marketing_strategist", label: "Marketing Strategist" }
];

export function AccountCreationModal({ 
  isOpen, 
  onClose, 
  submitterEmail, 
  ideaTitle,
  role = "stakeholder",
  producerSubRole,
  ideaObjectiveId,
  assessmentData
}: AccountCreationModalProps) {
  const [authMode, setAuthMode] = useState<"register" | "login">("register");
  const [accountType, setAccountType] = useState<"stakeholder" | "producer">(role);
  const [producerType, setProducerType] = useState<string>("");
  const [workSamples, setWorkSamples] = useState({
    description: "",
    portfolioUrl: "",
    uploadedFile: null as File | null,
  });
  const [showSkillAssessment, setShowSkillAssessment] = useState(false);
  const [skillAssessmentData, setSkillAssessmentData] = useState<any>(assessmentData);
  
  const [formData, setFormData] = useState({
    username: "",
    email: submitterEmail || "",
    password: "",
    confirmPassword: "",
    firstName: "",
    lastName: "",
    usernameOrEmail: "",
    loginPassword: "",
  });

  // Pre-populate data from assessment when available
  useEffect(() => {
    if (assessmentData && role === "producer") {
      setAccountType("producer");
      
      // Set producer type from assessment
      const specialization = assessmentData.creativeSpecialization || assessmentData.recommendedCategories?.[0];
      if (specialization) {
        setProducerType(specialization);
      }
      
      // Pre-populate work samples
      setWorkSamples(prev => ({
        ...prev,
        description: assessmentData.experienceDescription || "",
        portfolioUrl: assessmentData.workSamples?.[0] || ""
      }));
    }
  }, [assessmentData, role]);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const registerMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/auth/register", data);
      return response.json();
    },
    onSuccess: (userData) => {
      toast({
        title: "Account Created!",
        description: accountType === "producer" ? 
          "Welcome to CRTV Studio! Your assessment results have been saved." :
          "Welcome to CRTV Studio. Your ideas have been linked to your account.",
      });
      
      // Immediately set the user data in the auth query cache
      queryClient.setQueryData(["/api/auth/user"], userData);
      
      // Also invalidate to ensure fresh data
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      
      onClose();
      
      // Give React time to process the auth state change, then navigate
      setTimeout(() => {
        if (accountType === "producer") {
          window.location.href = "/producer/dashboard";
        } else {
          window.location.href = "/dashboard";
        }
      }, 100); // Reduced timeout
    },
    onError: (error: any) => {
      toast({
        title: "Registration Failed",
        description: error.message || "Failed to create account",
        variant: "destructive",
      });
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/auth/login", data);
      return response.json();
    },
    onSuccess: (userData) => {
      toast({
        title: "Welcome Back!",
        description: "Successfully logged in.",
      });
      
      // Immediately set the user data in the auth query cache
      queryClient.setQueryData(["/api/auth/user"], userData);
      
      // Also invalidate to ensure fresh data
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      
      onClose();
      
      // Give React time to process the auth state change, then navigate
      setTimeout(() => {
        if (userData.role === "producer") {
          window.location.href = "/producer/dashboard";
        } else {
          window.location.href = "/dashboard";
        }
      }, 100); // Reduced timeout and use userData.role
    },
    onError: (error: any) => {
      toast({
        title: "Login Failed",
        description: error.message || "Invalid credentials",
        variant: "destructive",
      });
    },
  });

  const handleRegister = () => {
    if (formData.password !== formData.confirmPassword) {
      toast({
        title: "Password Mismatch",
        description: "Passwords do not match",
        variant: "destructive",
      });
      return;
    }

    const registerData: any = {
      username: formData.username,
      email: formData.email,
      password: formData.password,
      firstName: formData.firstName,
      lastName: formData.lastName,
      role: accountType,
    };

    if (accountType === "producer") {
      registerData.producerType = producerType;
      registerData.workExperience = {
        description: workSamples.description,
        portfolioUrl: workSamples.portfolioUrl,
        // File upload would be handled separately
      };
      
      // Include skill assessment data if available
      if (skillAssessmentData) {
        registerData.skillAssessmentData = skillAssessmentData;
      }
    }

    registerMutation.mutate(registerData);
  };

  const handleLogin = () => {
    loginMutation.mutate({
      usernameOrEmail: formData.usernameOrEmail,
      password: formData.loginPassword,
    });
  };

  // Get tier label and color for assessment display
  const getTierInfo = (tier: number) => {
    const tiers = {
      1: { label: "Beginner", color: "bg-gray-100 text-gray-800", icon: Target },
      2: { label: "Developing", color: "bg-blue-100 text-blue-800", icon: Target },
      3: { label: "Competent", color: "bg-green-100 text-green-800", icon: Star },
      4: { label: "Advanced", color: "bg-purple-100 text-purple-800", icon: Star },
      5: { label: "Expert", color: "bg-yellow-100 text-yellow-800", icon: Trophy }
    };
    return tiers[tier as keyof typeof tiers] || tiers[3];
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {authMode === "register" ? "Create Your Account" : "Welcome Back"}
          </DialogTitle>
          <DialogDescription>
            {/* Assessment Results Display for Producers */}
            {role === "producer" && assessmentData && (
              <div className="mt-4 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-gray-900">Your Assessment Results</h3>
                  <div className="flex items-center gap-2">
                    {(() => {
                      const tierInfo = getTierInfo(assessmentData.recommendedTier);
                      const IconComponent = tierInfo.icon;
                      return (
                        <Badge className={tierInfo.color}>
                          <IconComponent className="w-3 h-3 mr-1" />
                          {tierInfo.label} Level
                        </Badge>
                      );
                    })()}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Overall Score:</span>
                    <span className="ml-2 font-medium">{assessmentData.overallScore?.toFixed(1)}/10</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Specialization:</span>
                    <span className="ml-2 font-medium capitalize">
                      {assessmentData.recommendedCategories?.[0]?.replace(/_/g, ' ') || 'General'}
                    </span>
                  </div>
                </div>
              </div>
            )}
            
            {/* Stakeholder Description */}
            {submitterEmail && ideaTitle && role === "stakeholder" && (
              <span className="text-primary font-medium">
                Link your "{ideaTitle}" idea to your account and access project tracking.
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={authMode} onValueChange={(value) => setAuthMode(value as any)}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="register">Create Account</TabsTrigger>
            <TabsTrigger value="login">Sign In</TabsTrigger>
          </TabsList>

          {/* Registration Tab */}
          <TabsContent value="register" className="space-y-4">
            {/* Show idea assessment results for stakeholders */}
            {accountType === "stakeholder" && assessmentData && (
              <Card className="border-blue-200 bg-blue-50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Target className="w-5 h-5 text-blue-600" />
                    Your Idea Assessment
                  </CardTitle>
                  <CardDescription>
                    Brief overview - full detailed analysis available after account creation
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {assessmentData.overallScore ? `${assessmentData.overallScore}/10` : "8.2/10"}
                      </div>
                      <div className="text-sm text-gray-600">Overall Score</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {assessmentData.estimatedPhases || "5"} Phases
                      </div>
                      <div className="text-sm text-gray-600">Project Phases</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <div className="text-lg font-semibold text-purple-600">
                        {assessmentData.estimatedTasks || "23"} Tasks
                      </div>
                      <div className="text-xs text-gray-600">Associated Tasks</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-semibold text-orange-600">
                        {assessmentData.estimatedTimeline || "3-4 months"}
                      </div>
                      <div className="text-xs text-gray-600">Timeline</div>
                    </div>
                  </div>
                  <div className="bg-blue-100 p-3 rounded-lg text-center">
                    <div className="text-sm text-blue-800 font-medium">
                      🎯 After creating your account, you'll access:
                    </div>
                    <div className="text-xs text-blue-700 mt-1">
                      • Detailed project breakdown with phases
                      • Complete task assignments and timelines  
                      • Team matching and resource planning
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Account Type Selection - Only show for stakeholders or when no role specified */}
            {role !== "producer" && (
              <div className="grid grid-cols-2 gap-4">
                <Card 
                  className={`cursor-pointer transition-all ${
                    accountType === "stakeholder" ? "ring-2 ring-primary" : ""
                  }`}
                  onClick={() => setAccountType("stakeholder")}
                >
                  <CardHeader className="text-center pb-2">
                    <User className="h-8 w-8 mx-auto text-primary" />
                    <CardTitle className="text-lg">Stakeholder</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-center">
                      Submit ideas and track project progress
                    </CardDescription>
                  </CardContent>
                </Card>

                <Card 
                  className={`cursor-pointer transition-all ${
                    accountType === "producer" ? "ring-2 ring-primary" : ""
                  }`}
                  onClick={() => setAccountType("producer")}
                >
                  <CardHeader className="text-center pb-2">
                    <Briefcase className="h-8 w-8 mx-auto text-primary" />
                    <CardTitle className="text-lg">Producer</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-center">
                      Execute tasks and deliver creative work
                    </CardDescription>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* For producers coming from assessment, show locked producer type */}
            {role === "producer" && (
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center gap-3">
                  <Briefcase className="h-6 w-6 text-blue-600" />
                  <div>
                    <h3 className="font-medium text-blue-900">Creative Producer Account</h3>
                    <p className="text-sm text-blue-700">
                      Based on your assessment, you're joining as a creative producer.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  placeholder="John"
                />
              </div>
              <div>
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  placeholder="Doe"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                placeholder="johndoe"
                required
              />
            </div>

            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="john@example.com"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  required
                />
              </div>
            </div>

            {/* Producer-specific fields */}
            {accountType === "producer" && (
              <div className="space-y-4 border-t pt-4">
                <h4 className="font-medium">Producer Information</h4>
                
                <div>
                  <Label htmlFor="producerType">Specialization</Label>
                  {/* Show assessment-based specialization if available */}
                  {assessmentData && role === "producer" ? (
                    <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                      <div className="flex items-center gap-2">
                        <span className="text-green-700 font-medium">
                          {producerTypes.find(t => t.value === producerType)?.label || 
                           assessmentData.creativeSpecialization?.replace(/_/g, ' ') || 'Creative Producer'}
                        </span>
                        <Badge variant="secondary" className="text-xs">From Assessment</Badge>
                      </div>
                    </div>
                  ) : (
                    <Select value={producerType} onValueChange={setProducerType}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select your specialization" />
                      </SelectTrigger>
                      <SelectContent>
                        {producerTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div>
                  <Label htmlFor="workDescription">Work Experience</Label>
                  {/* Show assessment description if available */}
                  {assessmentData && role === "producer" && assessmentData.experienceDescription ? (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                      <p className="text-sm text-gray-700 mb-2">{assessmentData.experienceDescription}</p>
                      <Badge variant="secondary" className="text-xs">From Assessment</Badge>
                    </div>
                  ) : (
                    <Textarea
                      id="workDescription"
                      value={workSamples.description}
                      onChange={(e) => setWorkSamples({ ...workSamples, description: e.target.value })}
                      placeholder="Describe your experience, skills, and notable projects..."
                      rows={4}
                    />
                  )}
                </div>

                <div>
                  <Label htmlFor="portfolioUrl">Portfolio URLs</Label>
                  {/* Show assessment portfolio links if available */}
                  {assessmentData && role === "producer" && assessmentData.workSamples?.length > 0 ? (
                    <div className="space-y-2">
                      {assessmentData.workSamples.map((url: string, index: number) => (
                        <div key={index} className="p-2 bg-purple-50 border border-purple-200 rounded-md">
                          <div className="flex items-center gap-2">
                            <LinkIcon className="h-4 w-4 text-purple-600" />
                            <a href={url} target="_blank" rel="noopener noreferrer" 
                               className="text-purple-700 hover:underline truncate flex-1">
                              {url}
                            </a>
                            <Badge variant="secondary" className="text-xs">From Assessment</Badge>
                          </div>
                        </div>
                      ))}
                      
                      {/* Option to add more */}
                      <div className="flex">
                        <LinkIcon className="h-4 w-4 mt-3 mr-2 text-gray-400" />
                        <Input
                          id="portfolioUrl"
                          value={workSamples.portfolioUrl}
                          onChange={(e) => setWorkSamples({ ...workSamples, portfolioUrl: e.target.value })}
                          placeholder="Add additional portfolio URL (optional)"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex">
                      <LinkIcon className="h-4 w-4 mt-3 mr-2 text-gray-400" />
                      <Input
                        id="portfolioUrl"
                        value={workSamples.portfolioUrl}
                        onChange={(e) => setWorkSamples({ ...workSamples, portfolioUrl: e.target.value })}
                        placeholder="https://yourportfolio.com"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <Label htmlFor="workSample">Upload Work Sample (PDF, JPG, PNG)</Label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                    <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                    <p className="text-sm text-gray-600">
                      Drag and drop or click to upload
                    </p>
                    <Input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setWorkSamples({ ...workSamples, uploadedFile: file });
                        }
                      }}
                    />
                  </div>
                  {workSamples.uploadedFile && (
                    <p className="text-sm text-green-600 mt-1">
                      Selected: {workSamples.uploadedFile.name}
                    </p>
                  )}
                </div>
              </div>
            )}

            <Button 
              onClick={handleRegister} 
              className="w-full"
              disabled={registerMutation.isPending}
            >
              {registerMutation.isPending ? "Creating Account..." : "Create Account"}
            </Button>
          </TabsContent>

          {/* Login Tab */}
          <TabsContent value="login" className="space-y-4">
            <div>
              <Label htmlFor="usernameOrEmail">Username or Email</Label>
              <Input
                id="usernameOrEmail"
                value={formData.usernameOrEmail}
                onChange={(e) => setFormData({ ...formData, usernameOrEmail: e.target.value })}
                placeholder="Enter username or email"
                required
              />
            </div>

            <div>
              <Label htmlFor="loginPassword">Password</Label>
              <Input
                id="loginPassword"
                type="password"
                value={formData.loginPassword}
                onChange={(e) => setFormData({ ...formData, loginPassword: e.target.value })}
                required
              />
            </div>

            <Button 
              onClick={handleLogin} 
              className="w-full"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? "Signing In..." : "Sign In"}
            </Button>
          </TabsContent>
        </Tabs>

        <div className="text-center text-sm text-gray-500">
          <p>Or continue with</p>
          <Button variant="outline" className="mt-2" onClick={() => window.location.href = "/api/login"}>
            Replit Auth
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}