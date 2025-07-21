import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";
import { Calendar, Users, User, Crown, Settings, Wrench } from "lucide-react";

interface ProjectCardProps {
  project: any;
  onStatusChange: (projectId: number, status: string) => void;
}

interface TeamMember {
  id: string;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
  role: string;
}

const priorityColors = {
  low: "bg-green-100 text-green-800",
  medium: "bg-yellow-100 text-yellow-800",
  high: "bg-red-100 text-red-800",
};

export function ProjectCard({ project, onStatusChange }: ProjectCardProps) {
  const formatDate = (date: string) => {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
  };

  const getPriorityColor = (priority: string) => {
    return priorityColors[priority as keyof typeof priorityColors] || priorityColors.medium;
  };

  const getTagColor = (index: number) => {
    const colors = [
      "bg-blue-100 text-blue-800",
      "bg-purple-100 text-purple-800",
      "bg-green-100 text-green-800",
      "bg-orange-100 text-orange-800",
    ];
    return colors[index % colors.length];
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'stakeholder': return <User className="h-3 w-3" />;
      case 'director': return <Crown className="h-3 w-3" />;
      case 'project_manager': return <Settings className="h-3 w-3" />;
      case 'producer': return <Wrench className="h-3 w-3" />;
      default: return <User className="h-3 w-3" />;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'stakeholder': return 'text-blue-600';
      case 'director': return 'text-purple-600';
      case 'project_manager': return 'text-green-600';
      case 'producer': return 'text-orange-600';
      default: return 'text-gray-600';
    }
  };

  const getDisplayName = (member: TeamMember | null) => {
    if (!member) return null;
    const firstName = member.firstName || '';
    const lastName = member.lastName || '';
    return firstName && lastName ? `${firstName} ${lastName}` : firstName || lastName || 'Unknown';
  };

  const tags = project.tags || [];
  const teamMembers = [project.stakeholder, project.director, project.projectManager].filter(Boolean);

  return (
    <Card className="shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
      <CardContent className="p-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-sm truncate">{project.title}</h4>
            <Badge className={`text-xs ${getPriorityColor(project.priority)}`}>
              {project.priority}
            </Badge>
          </div>
          
          <p className="text-xs text-gray-600 line-clamp-2">{project.description}</p>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-1">
              {tags.slice(0, 2).map((tag: string, index: number) => (
                <Badge key={tag} variant="outline" className={`text-xs ${getTagColor(index)}`}>
                  {tag}
                </Badge>
              ))}
              {tags.length > 2 && (
                <Badge variant="outline" className="text-xs">
                  +{tags.length - 2}
                </Badge>
              )}
            </div>
            
            <div className="flex items-center space-x-2 text-xs text-gray-500">
              {project.dueDate && (
                <div className="flex items-center space-x-1">
                  <Calendar className="h-3 w-3" />
                  <span>{formatDate(project.dueDate)}</span>
                </div>
              )}
            </div>
          </div>
          
          {project.progress !== undefined && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">Progress</span>
                <span className="text-xs font-medium text-gray-900">{project.progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-1">
                <div 
                  className="bg-primary h-1 rounded-full transition-all duration-300" 
                  style={{ width: `${project.progress}%` }}
                ></div>
              </div>
            </div>
          )}
          
          {/* Team Members Section */}
          {teamMembers.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-600">Team</span>
                <span className="text-xs text-gray-500">{teamMembers.length} members</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {teamMembers.slice(0, 3).map((member: TeamMember) => (
                  <div key={member.id} className="flex items-center space-x-1 bg-gray-50 rounded-full px-2 py-1">
                    <Avatar 
                      src={member.profileImageUrl || undefined}
                      fallback={getDisplayName(member) || '?'}
                      size="sm"
                    />
                    <div className="flex items-center space-x-1">
                      <span className={`${getRoleColor(member.role)}`}>
                        {getRoleIcon(member.role)}
                      </span>
                      <span className="text-xs font-medium text-gray-700 max-w-16 truncate">
                        {getDisplayName(member)?.split(' ')[0] || 'Unknown'}
                      </span>
                    </div>
                  </div>
                ))}
                {teamMembers.length > 3 && (
                  <div className="flex items-center justify-center bg-gray-100 rounded-full w-6 h-6">
                    <span className="text-xs text-gray-600">+{teamMembers.length - 3}</span>
                  </div>
                )}
              </div>
            </div>
          )}
          
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center space-x-2">
              {project.phase && (
                <Badge variant="outline" className="text-xs">
                  {project.phase.replace('_', ' ')}
                </Badge>
              )}
            </div>
            
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-xs text-primary hover:bg-primary/10"
              onClick={() => console.log('View project details:', project.id)}
              disabled={!project.id}
            >
              View Details
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
