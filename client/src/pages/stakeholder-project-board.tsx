import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Play, 
  CheckCircle2, 
  Clock, 
  Users, 
  Target, 
  TrendingUp,
  Calendar,
  DollarSign,
  Lightbulb
} from "lucide-react";
import { useParams } from "wouter";

interface ProjectBoardData {
  ideaObjective: any;
  projects: any[];
  overallProgress: number;
  currentStage: number;
}

const stageInfo: Record<number, { name: string; icon: any; color: string }> = {
  1: { name: "Idea Inception", icon: Lightbulb, color: "bg-blue-50 text-blue-700" },
  2: { name: "Design & Brand", icon: Target, color: "bg-purple-50 text-purple-700" },
  3: { name: "Campaign Development", icon: TrendingUp, color: "bg-orange-50 text-orange-700" },
  4: { name: "Production", icon: Play, color: "bg-green-50 text-green-700" },
  5: { name: "Launch", icon: CheckCircle2, color: "bg-emerald-50 text-emerald-700" },
};

export default function StakeholderProjectBoard() {
  const { ideaId } = useParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: boardData, isLoading, error } = useQuery<ProjectBoardData>({
    queryKey: ["/api/project-board/idea-objective", ideaId],
    enabled: !!ideaId,
  });

  const createProjectsMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", `/api/ideas/${ideaId}/create-projects`);
    },
    onSuccess: async (response) => {
      const data = await response.json();
      toast({
        title: "Projects Created Successfully!",
        description: `Created ${data.totalProjects || 'multiple'} project phases with AI-powered task breakdown.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/project-board/idea-objective", ideaId] });
    },
    onError: (error: any) => {
      toast({
        title: "Project Creation Failed",
        description: error.message || "Failed to create projects from idea",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Project Board Not Found</h2>
          <p className="text-gray-600">The requested project board could not be loaded.</p>
        </div>
      </div>
    );
  }

  const { ideaObjective, projects, overallProgress, currentStage } = boardData || {};

  // If no projects exist yet, show creation interface
  if (!projects || projects.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <Card className="text-center">
            <CardHeader>
              <CardTitle className="text-2xl">Ready to Start Your Project?</CardTitle>
              <CardDescription className="text-lg">
                Your idea "{ideaObjective?.title}" has been submitted and assessed.
                Create your structured 5-stage project workflow to begin development.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-blue-50 p-4 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2">What happens next:</h3>
                <ul className="text-left text-blue-700 space-y-1">
                  <li>• AI will break down your idea into 5 project stages</li>
                  <li>• Each stage gets specific checkpoints and tasks</li>
                  <li>• Tasks are automatically assigned to skilled producers</li>
                  <li>• You can track progress through your project board</li>
                </ul>
              </div>
              
              <Button 
                size="lg" 
                onClick={() => createProjectsMutation.mutate()}
                disabled={createProjectsMutation.isPending}
                className="w-full md:w-auto"
              >
                {createProjectsMutation.isPending ? (
                  <>
                    <Clock className="mr-2 h-4 w-4 animate-spin" />
                    Creating Projects...
                  </>
                ) : (
                  <>
                    <Play className="mr-2 h-4 w-4" />
                    Create Project Workflow
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-lg p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {ideaObjective?.title}
              </h1>
              <p className="text-gray-600 mb-4">{ideaObjective?.description}</p>
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                {ideaObjective?.targetAudience && (
                  <div className="flex items-center">
                    <Users className="h-4 w-4 mr-1" />
                    {ideaObjective.targetAudience}
                  </div>
                )}
                {ideaObjective?.budget && (
                  <div className="flex items-center">
                    <DollarSign className="h-4 w-4 mr-1" />
                    {ideaObjective.budget}
                  </div>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-green-600">{boardData?.overallProgress || 0}%</div>
              <div className="text-sm text-gray-500">Overall Progress</div>
            </div>
          </div>
          
          <div className="mt-6">
            <Progress value={boardData?.overallProgress || 0} className="h-2" />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>Project Started</span>
              <span>Completion</span>
            </div>
          </div>
        </div>

        {/* Project Stages */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {projects.map((project, index) => {
            const stageNum = index + 1;
            const stage = stageInfo[stageNum];
            const StageIcon = stage.icon;
            const isActive = stageNum === currentStage;
            const isCompleted = project.status === "completed";
            const completionRate = project.taskCount > 0 ? 
              Math.round((project.completedTaskCount / project.taskCount) * 100) : 0;

            return (
              <Card key={project.id} className={`${isActive ? 'ring-2 ring-blue-500' : ''}`}>
                <CardHeader className="pb-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${stage.color} mb-2`}>
                    <StageIcon className="h-4 w-4" />
                  </div>
                  <CardTitle className="text-sm font-medium">
                    Stage {stageNum}: {stage.name}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {project.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs text-gray-600">Progress</span>
                        <span className="text-xs font-medium">{completionRate}%</span>
                      </div>
                      <Progress value={completionRate} className="h-1" />
                    </div>
                    
                    <div className="flex justify-between text-xs">
                      <span>{project.completedTaskCount} of {project.taskCount} tasks</span>
                      <Badge variant={isCompleted ? "default" : "secondary"} className="text-xs">
                        {project.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    
                    {project.checkpoints && project.checkpoints.length > 0 && (
                      <div className="pt-2 border-t">
                        <div className="text-xs font-medium text-gray-700 mb-1">
                          Key Checkpoints:
                        </div>
                        <div className="space-y-1">
                          {project.checkpoints.slice(0, 2).map((checkpoint: any, cpIndex: number) => (
                            <div key={checkpoint.id} className="flex items-center text-xs">
                              <div className={`w-2 h-2 rounded-full mr-2 ${
                                checkpoint.status === 'completed' ? 'bg-green-500' :
                                checkpoint.status === 'in_progress' ? 'bg-blue-500' : 'bg-gray-300'
                              }`} />
                              <span className="truncate">{checkpoint.title}</span>
                            </div>
                          ))}
                          {project.checkpoints.length > 2 && (
                            <div className="text-xs text-gray-400">
                              +{project.checkpoints.length - 2} more checkpoints
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Detailed Stage View */}
        <Card>
          <CardHeader>
            <CardTitle>Project Stages Detail</CardTitle>
            <CardDescription>
              Track progress across all project phases and their deliverables
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue={`stage-${currentStage}`} className="w-full">
              <TabsList className="grid grid-cols-5 w-full">
                {projects.map((project, index) => {
                  const stageNum = index + 1;
                  const stage = stageInfo[stageNum];
                  return (
                    <TabsTrigger key={project.id} value={`stage-${stageNum}`} className="text-xs">
                      Stage {stageNum}
                    </TabsTrigger>
                  );
                })}
              </TabsList>
              
              {projects.map((project, index) => {
                const stageNum = index + 1;
                return (
                  <TabsContent key={project.id} value={`stage-${stageNum}`} className="mt-6">
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-lg font-semibold mb-2">{project.phaseTitle}</h3>
                        <p className="text-gray-600 mb-4">{project.description}</p>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                          <div className="text-center p-3 bg-gray-50 rounded-lg">
                            <div className="text-2xl font-bold text-blue-600">{project.taskCount}</div>
                            <div className="text-sm text-gray-600">Total Tasks</div>
                          </div>
                          <div className="text-center p-3 bg-gray-50 rounded-lg">
                            <div className="text-2xl font-bold text-green-600">{project.completedTaskCount}</div>
                            <div className="text-sm text-gray-600">Completed</div>
                          </div>
                          <div className="text-center p-3 bg-gray-50 rounded-lg">
                            <div className="text-2xl font-bold text-orange-600">{project.checkpoints?.length || 0}</div>
                            <div className="text-sm text-gray-600">Checkpoints</div>
                          </div>
                          <div className="text-center p-3 bg-gray-50 rounded-lg">
                            <div className="text-2xl font-bold text-purple-600">{project.tags?.length || 0}</div>
                            <div className="text-sm text-gray-600">Team Members</div>
                          </div>
                        </div>
                      </div>

                      {/* Checkpoints for this stage */}
                      {project.checkpoints && project.checkpoints.length > 0 && (
                        <div>
                          <h4 className="font-medium mb-4">Checkpoints & Tasks</h4>
                          <div className="space-y-4">
                            {project.checkpoints.map((checkpoint) => (
                              <Card key={checkpoint.id} className="border-l-4 border-l-blue-500">
                                <CardHeader className="pb-3">
                                  <div className="flex items-center justify-between">
                                    <CardTitle className="text-base">{checkpoint.title}</CardTitle>
                                    <Badge variant={
                                      checkpoint.status === 'completed' ? 'default' :
                                      checkpoint.status === 'in_progress' ? 'secondary' : 'outline'
                                    }>
                                      {checkpoint.status.replace('_', ' ')}
                                    </Badge>
                                  </div>
                                  <CardDescription>{checkpoint.description}</CardDescription>
                                </CardHeader>
                                <CardContent className="pt-0">
                                  {checkpoint.tasks && checkpoint.tasks.length > 0 && (
                                    <div className="space-y-2">
                                      <div className="text-sm font-medium">Tasks:</div>
                                      {checkpoint.tasks.map((task: any) => (
                                        <div key={task.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                                          <div className="flex items-center">
                                            <div className={`w-3 h-3 rounded-full mr-3 ${
                                              task.status === 'completed' ? 'bg-green-500' :
                                              task.status === 'in_progress' ? 'bg-blue-500' :
                                              task.status === 'assigned' ? 'bg-yellow-500' : 'bg-gray-300'
                                            }`} />
                                            <span className="text-sm">{task.title}</span>
                                          </div>
                                          <div className="flex items-center space-x-2">
                                            {task.assignedTo && (
                                              <Badge variant="outline" className="text-xs">
                                                Assigned
                                              </Badge>
                                            )}
                                            <Badge variant="secondary" className="text-xs">
                                              {task.status}
                                            </Badge>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </TabsContent>
                );
              })}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}