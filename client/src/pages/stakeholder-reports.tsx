import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { 
  Lightbulb, 
  Target, 
  TrendingUp,
  Play,
  CheckCircle2,
  DollarSign,
  Clock,
  Users,
  BarChart3
} from "lucide-react";
import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";

const stageInfo: Record<number, { name: string; icon: any; color: string }> = {
  1: { name: "Idea Inception", icon: Lightbulb, color: "bg-blue-50 text-blue-700" },
  2: { name: "Design & Brand", icon: Target, color: "bg-purple-50 text-purple-700" },
  3: { name: "Campaign Development", icon: TrendingUp, color: "bg-orange-50 text-orange-700" },
  4: { name: "Production", icon: Play, color: "bg-green-50 text-green-700" },
  5: { name: "Launch", icon: CheckCircle2, color: "bg-emerald-50 text-emerald-700" },
};

export default function StakeholderReports() {
  const { user } = useAuth();

  const { data: myIdeas = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/ideas/my-ideas"],
    enabled: !!user && user.role === 'stakeholder',
  });

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="text-sm text-gray-500 mt-2">Loading your project reports...</p>
          </div>
        </div>
      </div>
    );
  }

  const totalProjects = myIdeas.reduce((sum, idea) => sum + (idea.projectCount || 0), 0);
  const totalTasks = myIdeas.reduce((sum, idea) => sum + (idea.totalTasks || 0), 0);
  const avgProgress = myIdeas.length > 0 
    ? myIdeas.reduce((sum, idea) => sum + (idea.overallProgress || 0), 0) / myIdeas.length 
    : 0;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <BarChart3 className="h-6 w-6 mr-2" />
            Project Reports & Progress
          </h1>
          <p className="text-gray-600 mt-1">
            Track your idea development through phases, checkpoints, and costs
          </p>
        </div>
        <Button asChild>
          <Link href="/submit-idea">
            <Lightbulb className="h-4 w-4 mr-2" />
            Submit New Idea
          </Link>
        </Button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">{myIdeas.length}</div>
              <p className="text-sm text-gray-600">Ideas Submitted</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600">{totalProjects}</div>
              <p className="text-sm text-gray-600">Project Phases</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600">{totalTasks}</div>
              <p className="text-sm text-gray-600">Total Tasks</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-orange-600">{Math.round(avgProgress)}%</div>
              <p className="text-sm text-gray-600">Avg Progress</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Individual Idea Reports */}
      <div className="space-y-6">
        <h2 className="text-xl font-semibold text-gray-900">Idea Development Reports</h2>
        
        {myIdeas.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Lightbulb className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Ideas Yet</h3>
              <p className="text-gray-600 mb-4">Submit your first idea to start tracking its development progress.</p>
              <Button asChild>
                <Link href="/submit-idea">Submit Your First Idea</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          myIdeas.map((idea) => (
            <Card key={idea.id} className="overflow-hidden">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center">
                      <Lightbulb className="h-5 w-5 mr-2 text-yellow-600" />
                      {idea.title}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {idea.description}
                    </CardDescription>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-green-600">
                      {Math.round(idea.overallProgress || 0)}%
                    </div>
                    <div className="text-sm text-gray-500">Complete</div>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-6">
                {/* Overall Progress */}
                <div>
                  <div className="flex justify-between text-sm text-gray-600 mb-2">
                    <span>Overall Progress</span>
                    <span>{Math.round(idea.overallProgress || 0)}%</span>
                  </div>
                  <Progress value={idea.overallProgress || 0} className="h-2" />
                </div>

                {/* Project Phases Overview */}
                {idea.projects && idea.projects.length > 0 && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Project Phases</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                      {idea.projects.map((project: any, index: number) => {
                        const stageNum = index + 1;
                        const stage = stageInfo[stageNum];
                        const StageIcon = stage?.icon || Lightbulb;
                        const completionRate = project.taskCount > 0 ? 
                          Math.round((project.completedTaskCount / project.taskCount) * 100) : 0;

                        return (
                          <div key={project.id} className="bg-gray-50 rounded-lg p-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${stage?.color || 'bg-gray-100'} mb-2`}>
                              <StageIcon className="h-4 w-4" />
                            </div>
                            <div className="text-sm font-medium text-gray-900 mb-1">
                              Stage {stageNum}
                            </div>
                            <div className="text-xs text-gray-600 mb-2">
                              {stage?.name || 'Unknown Stage'}
                            </div>
                            <div className="text-xs text-gray-500">
                              {completionRate}% Complete
                            </div>
                            <Progress value={completionRate} className="h-1 mt-1" />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Key Metrics */}
                <div className="grid grid-cols-3 gap-4 pt-4 border-t">
                  <div className="text-center">
                    <div className="text-lg font-semibold text-gray-900">{idea.projectCount || 0}</div>
                    <div className="text-sm text-gray-600">Project Phases</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-semibold text-gray-900">{idea.totalTasks || 0}</div>
                    <div className="text-sm text-gray-600">Total Tasks</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-semibold text-gray-900">
                      {idea.currentStage || 1}/5
                    </div>
                    <div className="text-sm text-gray-600">Current Stage</div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="text-sm text-gray-500">
                    Submitted {formatDistanceToNow(new Date(idea.createdAt), { addSuffix: true })}
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/stakeholder/project-board/${idea.id}`}>
                      View Detailed Progress
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}