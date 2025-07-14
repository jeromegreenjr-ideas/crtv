import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Users, Calendar } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const statusColors = {
  ideas: "bg-gray-100 text-gray-800",
  planning: "bg-yellow-100 text-yellow-800",
  in_progress: "bg-blue-100 text-blue-800",
  review: "bg-orange-100 text-orange-800",
  completed: "bg-green-100 text-green-800",
};

export function RecentProjects() {
  const { data: projects = [], isLoading } = useQuery({
    queryKey: ["/api/projects"],
  });

  const recentProjects = projects.slice(0, 3);

  if (isLoading) {
    return (
      <Card className="shadow-sm border border-gray-200">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Recent Projects</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="h-20 bg-gray-200 rounded-lg"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm border border-gray-200">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">Recent Projects</CardTitle>
          <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80">
            View All
          </Button>
        </div>
        <p className="text-sm text-gray-600">Your most active projects and their progress</p>
      </CardHeader>
      
      <CardContent>
        {recentProjects.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500">No projects found</p>
            <p className="text-sm text-gray-400 mt-1">Start by creating your first project</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentProjects.map((project: any) => (
              <div key={project.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-gray-900">{project.title}</h3>
                    <Badge className={`text-xs ${statusColors[project.status as keyof typeof statusColors]}`}>
                      {project.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center space-x-4 text-sm text-gray-600 mb-3">
                    <div className="flex items-center space-x-1">
                      <Users className="h-4 w-4" />
                      <span>
                        {[project.sourceId, project.directorId, project.projectManagerId]
                          .filter(Boolean).length} members
                      </span>
                    </div>
                    
                    {project.dueDate && (
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-4 w-4" />
                        <span>Due {formatDistanceToNow(new Date(project.dueDate), { addSuffix: true })}</span>
                      </div>
                    )}
                  </div>
                  
                  {project.progress !== undefined && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm text-gray-600">Progress</span>
                        <span className="text-sm font-medium text-gray-900">{project.progress}% complete</span>
                      </div>
                      <Progress value={project.progress} className="h-2" />
                    </div>
                  )}
                </div>
                
                <Button variant="ghost" size="sm" className="ml-4 text-primary hover:bg-primary/10">
                  View Details
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
