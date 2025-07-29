import { useState } from "react";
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
import { Upload, User, Briefcase, Link as LinkIcon } from "lucide-react";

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
  const [accountType, setAccountType] = useState<"stakeholder" | "producer">("stakeholder");
  const [producerType, setProducerType] = useState<string>("");
  const [workSamples, setWorkSamples] = useState({
    description: "",
    portfolioUrl: "",
    uploadedFile: null as File | null,
  });
  const [showSkillAssessment, setShowSkillAssessment] = useState(false);
  const [skillAssessmentData, setSkillAssessmentData] = useState<any>(null);
  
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

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const registerMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/auth/register", data);
    },
    onSuccess: () => {
      toast({
        title: "Account Created!",
        description: "Welcome to CRTV Studio. Your ideas have been linked to your account.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      onClose();
      window.location.reload(); // Refresh to update auth state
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
      return await apiRequest("POST", "/api/auth/login", data);
    },
    onSuccess: () => {
      toast({
        title: "Welcome Back!",
        description: "Successfully logged in.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      onClose();
      window.location.reload(); // Refresh to update auth state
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

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {authMode === "register" ? "Create Your Account" : "Welcome Back"}
          </DialogTitle>
          <DialogDescription>
            {submitterEmail && ideaTitle && (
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
                </div>

                <div>
                  <Label htmlFor="workDescription">Work Experience</Label>
                  <Textarea
                    id="workDescription"
                    value={workSamples.description}
                    onChange={(e) => setWorkSamples({ ...workSamples, description: e.target.value })}
                    placeholder="Describe your experience, skills, and notable projects..."
                    rows={4}
                  />
                </div>

                <div>
                  <Label htmlFor="portfolioUrl">Portfolio URL</Label>
                  <div className="flex">
                    <LinkIcon className="h-4 w-4 mt-3 mr-2 text-gray-400" />
                    <Input
                      id="portfolioUrl"
                      value={workSamples.portfolioUrl}
                      onChange={(e) => setWorkSamples({ ...workSamples, portfolioUrl: e.target.value })}
                      placeholder="https://yourportfolio.com"
                    />
                  </div>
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