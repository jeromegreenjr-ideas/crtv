import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { 
  User, 
  Briefcase, 
  Globe, 
  Link, 
  Save, 
  Camera,
  Plus,
  X,
  Moon,
  Sun,
  Star,
  Edit,
  ChevronRight
} from "lucide-react";
import type { UserProfile } from "@shared/schema";

const roleColors = {
  stakeholder: "bg-purple-100 text-purple-800",
  director: "bg-blue-100 text-blue-800",
  project_manager: "bg-green-100 text-green-800",
  producer: "bg-orange-100 text-orange-800",
  hr: "bg-red-100 text-red-800",
};

const levelColors = {
  1: "bg-gray-100 text-gray-800",
  2: "bg-blue-100 text-blue-800", 
  3: "bg-purple-100 text-purple-800",
  4: "bg-orange-100 text-orange-800",
  5: "bg-yellow-100 text-yellow-800",
};

export default function ProfilePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [newSkill, setNewSkill] = useState("");
  const [newAbility, setNewAbility] = useState("");

  const { data: profile, isLoading } = useQuery<UserProfile>({
    queryKey: ["/api/user-profile", user?.id],
    enabled: !!user?.id,
  });

  const [formData, setFormData] = useState<Partial<UserProfile>>({
    bio: "",
    pronouns: "",
    timezone: "",
    linkedinUrl: "",
    portfolioUrl: "",
    skills: [],
    abilities: [],
    modePreference: "light",
    isPublic: true,
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        bio: profile.bio || "",
        pronouns: profile.pronouns || "",
        timezone: profile.timezone || "",
        linkedinUrl: profile.linkedinUrl || "",
        portfolioUrl: profile.portfolioUrl || "",
        skills: profile.skills || [],
        abilities: profile.abilities || [],
        modePreference: profile.modePreference || "light",
        isPublic: profile.isPublic ?? true,
      });
    }
  }, [profile]);

  const updateProfileMutation = useMutation({
    mutationFn: async (data: Partial<UserProfile>) => {
      return await apiRequest("PATCH", `/api/user-profile/${user?.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user-profile", user?.id] });
      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
      setIsEditing(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update profile",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    updateProfileMutation.mutate(formData);
  };

  const addSkill = () => {
    if (newSkill.trim() && !formData.skills?.includes(newSkill.trim())) {
      setFormData({
        ...formData,
        skills: [...(formData.skills || []), newSkill.trim()],
      });
      setNewSkill("");
    }
  };

  const removeSkill = (skill: string) => {
    setFormData({
      ...formData,
      skills: formData.skills?.filter(s => s !== skill) || [],
    });
  };

  const addAbility = () => {
    if (newAbility.trim() && !formData.abilities?.includes(newAbility.trim())) {
      setFormData({
        ...formData,
        abilities: [...(formData.abilities || []), newAbility.trim()],
      });
      setNewAbility("");
    }
  };

  const removeAbility = (ability: string) => {
    setFormData({
      ...formData,
      abilities: formData.abilities?.filter(a => a !== ability) || [],
    });
  };

  const toggleTheme = () => {
    const newTheme = formData.modePreference === "light" ? "dark" : "light";
    setFormData({ ...formData, modePreference: newTheme });
    // Optionally update actual theme
    document.documentElement.classList.toggle("dark", newTheme === "dark");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="text-sm text-gray-500 mt-2">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container-grid responsive-padding">
      {/* Profile Header */}
      <Card className="crtv-card mb-6">
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={user?.profileImageUrl || profile?.profileImage || undefined} />
                  <AvatarFallback>
                    {user?.firstName?.[0]}{user?.lastName?.[0]}
                  </AvatarFallback>
                </Avatar>
                {isEditing && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="absolute bottom-0 right-0 h-8 w-8 p-0 rounded-full"
                  >
                    <Camera className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {user?.firstName} {user?.lastName}
                </h1>
                <div className="flex items-center space-x-2 mt-1">
                  <Badge className={roleColors[user?.role as keyof typeof roleColors] || "bg-gray-100"}>
                    {user?.role?.replace('_', ' ')}
                  </Badge>
                  <Badge className={levelColors[profile?.level as keyof typeof levelColors] || "bg-gray-100"}>
                    <Star className="h-3 w-3 mr-1" />
                    Level {profile?.level || 1}
                  </Badge>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={toggleTheme}
                className="h-9 w-9 p-0"
              >
                {formData.modePreference === "light" ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4" />
                )}
              </Button>
              <Button
                variant={isEditing ? "outline" : "default"}
                onClick={() => isEditing ? handleSave() : setIsEditing(true)}
                disabled={updateProfileMutation.isPending}
              >
                {isEditing ? (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </>
                ) : (
                  <>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Profile
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Bio Section */}
          <div className="space-y-4">
            <div>
              <Label>Bio</Label>
              {isEditing ? (
                <Textarea
                  value={formData.bio || ""}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  placeholder="Tell us about yourself..."
                  className="mt-1"
                  rows={3}
                />
              ) : (
                <p className="text-sm text-gray-600 mt-1">
                  {profile?.bio || "No bio added yet"}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label>Pronouns</Label>
                {isEditing ? (
                  <Input
                    value={formData.pronouns || ""}
                    onChange={(e) => setFormData({ ...formData, pronouns: e.target.value })}
                    placeholder="e.g., they/them"
                    className="mt-1"
                  />
                ) : (
                  <p className="text-sm text-gray-600 mt-1">
                    {profile?.pronouns || "Not specified"}
                  </p>
                )}
              </div>

              <div>
                <Label>Timezone</Label>
                {isEditing ? (
                  <Input
                    value={formData.timezone || ""}
                    onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                    placeholder="e.g., EST, PST"
                    className="mt-1"
                  />
                ) : (
                  <p className="text-sm text-gray-600 mt-1">
                    {profile?.timezone || "Not specified"}
                  </p>
                )}
              </div>

              <div>
                <Label>Profile Visibility</Label>
                <div className="flex items-center space-x-2 mt-1">
                  <Switch
                    checked={formData.isPublic}
                    onCheckedChange={(checked) => setFormData({ ...formData, isPublic: checked })}
                    disabled={!isEditing}
                  />
                  <span className="text-sm text-gray-600">
                    {formData.isPublic ? "Public" : "Private"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Skills & Abilities */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <Card className="crtv-card">
          <CardHeader>
            <CardTitle className="text-lg">Skills</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {isEditing && (
                <div className="flex space-x-2">
                  <Input
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    placeholder="Add a skill"
                    onKeyPress={(e) => e.key === "Enter" && addSkill()}
                  />
                  <Button size="sm" onClick={addSkill}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {formData.skills?.map((skill) => (
                  <Badge key={skill} variant="secondary" className="crtv-badge">
                    {skill}
                    {isEditing && (
                      <X
                        className="h-3 w-3 ml-1 cursor-pointer"
                        onClick={() => removeSkill(skill)}
                      />
                    )}
                  </Badge>
                ))}
                {(!formData.skills || formData.skills.length === 0) && !isEditing && (
                  <p className="text-sm text-gray-500">No skills added yet</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="crtv-card">
          <CardHeader>
            <CardTitle className="text-lg">Abilities</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {isEditing && (
                <div className="flex space-x-2">
                  <Input
                    value={newAbility}
                    onChange={(e) => setNewAbility(e.target.value)}
                    placeholder="Add an ability"
                    onKeyPress={(e) => e.key === "Enter" && addAbility()}
                  />
                  <Button size="sm" onClick={addAbility}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {formData.abilities?.map((ability) => (
                  <Badge key={ability} variant="secondary" className="crtv-badge">
                    {ability}
                    {isEditing && (
                      <X
                        className="h-3 w-3 ml-1 cursor-pointer"
                        onClick={() => removeAbility(ability)}
                      />
                    )}
                  </Badge>
                ))}
                {(!formData.abilities || formData.abilities.length === 0) && !isEditing && (
                  <p className="text-sm text-gray-500">No abilities added yet</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Links */}
      <Card className="crtv-card">
        <CardHeader>
          <CardTitle className="text-lg">Professional Links</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>LinkedIn Profile</Label>
              {isEditing ? (
                <Input
                  value={formData.linkedinUrl || ""}
                  onChange={(e) => setFormData({ ...formData, linkedinUrl: e.target.value })}
                  placeholder="https://linkedin.com/in/yourprofile"
                  className="mt-1"
                />
              ) : (
                <div className="mt-1">
                  {profile?.linkedinUrl ? (
                    <a
                      href={profile.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:underline flex items-center"
                    >
                      <Link className="h-3 w-3 mr-1" />
                      View LinkedIn Profile
                      <ChevronRight className="h-3 w-3 ml-1" />
                    </a>
                  ) : (
                    <p className="text-sm text-gray-500">Not added</p>
                  )}
                </div>
              )}
            </div>

            <div>
              <Label>Portfolio Website</Label>
              {isEditing ? (
                <Input
                  value={formData.portfolioUrl || ""}
                  onChange={(e) => setFormData({ ...formData, portfolioUrl: e.target.value })}
                  placeholder="https://yourportfolio.com"
                  className="mt-1"
                />
              ) : (
                <div className="mt-1">
                  {profile?.portfolioUrl ? (
                    <a
                      href={profile.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:underline flex items-center"
                    >
                      <Globe className="h-3 w-3 mr-1" />
                      View Portfolio
                      <ChevronRight className="h-3 w-3 ml-1" />
                    </a>
                  ) : (
                    <p className="text-sm text-gray-500">Not added</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}