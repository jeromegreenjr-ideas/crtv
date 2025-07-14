import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDistanceToNow } from "date-fns";
import { Calendar, Users } from "lucide-react";

interface ProjectCardProps {
  project: any;
  onStatusChange: (projectId: number, status: string) => void;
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

  const tags = project.tags || [];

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
          
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center space-x-1 text-xs text-gray-500">
              <Users className="h-3 w-3" />
              <span>
                {[project.stakeholderId, project.directorId, project.projectManagerId]
                  .filter(Boolean).length} members
              </span>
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
