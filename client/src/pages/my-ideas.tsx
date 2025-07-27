import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { 
  Lightbulb, 
  Eye, 
  Calendar, 
  Users, 
  MoreHorizontal,
  Search,
  Filter,
  Plus,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const statusColors = {
  ideas: "crtv-status-ideas",
  planning: "crtv-status-planning",
  in_progress: "crtv-status-in-progress",
  review: "crtv-status-review",
  completed: "crtv-status-completed",
};

const priorityColors = {
  low: "crtv-priority-low",
  medium: "crtv-priority-medium",
  high: "crtv-priority-high",
};

function IdeaCard({ project, onViewDetails }: { project: any; onViewDetails: (project: any) => void }) {
  const formatDate = (date: string) => {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "ideas":
        return <Lightbulb className="h-4 w-4" />;
      case "planning":
        return <Clock className="h-4 w-4" />;
      case "in_progress":
        return <TrendingUp className="h-4 w-4" />;
      case "review":
        return <Eye className="h-4 w-4" />;
      case "completed":
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const tags = Array.isArray(project.tags) ? project.tags : [];

  return (
    <Card className="crtv-card">
      <CardContent className="p-6">
        <div className="space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-2">{project.title}</h3>
              <p className="text-sm text-gray-600 line-clamp-2">{project.description}</p>
            </div>
            <div className="flex items-center space-x-2">
              <Badge className={`text-xs ${priorityColors[project.priority as keyof typeof priorityColors]}`}>
                {project.priority}
              </Badge>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                <MoreHorizontal className="h-3 w-3" />
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              {getStatusIcon(project.status)}
              <Badge className={`text-xs ${statusColors[project.status as keyof typeof statusColors]}`}>
                {project.status.replace('_', ' ')}
              </Badge>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <Calendar className="h-3 w-3" />
              <span>Created {formatDate(project.createdAt)}</span>
            </div>
          </div>

          {project.progress !== undefined && project.progress > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Progress</span>
                <span className="text-sm font-medium text-gray-900">{project.progress}%</span>
              </div>
              <Progress value={project.progress} className="h-2" />
            </div>
          )}

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {tags.slice(0, 3).map((tag: string, index: number) => (
                <Badge key={tag} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
              {tags.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{tags.length - 3} more
                </Badge>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center space-x-4 text-sm text-gray-500">
              <div className="flex items-center space-x-1">
                <Users className="h-3 w-3" />
                <span>
                  {[project.sourceId, project.directorId, project.projectManagerId]
                    .filter(Boolean).length} members
                </span>
              </div>
              {project.dueDate && (
                <div className="flex items-center space-x-1">
                  <Calendar className="h-3 w-3" />
                  <span>Due {formatDate(project.dueDate)}</span>
                </div>
              )}
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => onViewDetails(project)}
              className="text-primary hover:bg-primary/10"
            >
              <Eye className="h-3 w-3 mr-1" />
              View Details
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function IdeaDetailsDialog({ project, open, onOpenChange }: { 
  project: any; 
  open: boolean; 
  onOpenChange: (open: boolean) => void; 
}) {
  if (!project) return null;

  const objectives = Array.isArray(project.objectives) ? project.objectives : [];
  const goals = Array.isArray(project.goals) ? project.goals : [];
  const tags = Array.isArray(project.tags) ? project.tags : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>{project.title}</span>
            <Badge className={`${statusColors[project.status as keyof typeof statusColors]}`}>
              {project.status.replace('_', ' ')}
            </Badge>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Priority</h4>
              <Badge className={`${priorityColors[project.priority as keyof typeof priorityColors]}`}>
                {project.priority}
              </Badge>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Progress</h4>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{project.progress || 0}%</span>
                </div>
                <Progress value={project.progress || 0} className="h-2" />
              </div>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Team Size</h4>
              <div className="flex items-center space-x-1">
                <Users className="h-4 w-4 text-gray-500" />
                <span className="text-sm text-gray-600">
                  {[project.sourceId, project.directorId, project.projectManagerId]
                    .filter(Boolean).length} members
                </span>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Description</h4>
            <p className="text-sm text-gray-700">{project.description}</p>
          </div>

          {/* Brief */}
          {project.brief && (
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Project Brief</h4>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-700">{project.brief}</p>
              </div>
            </div>
          )}

          {/* Objectives */}
          {objectives.length > 0 && (
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Objectives</h4>
              <ul className="space-y-1">
                {objectives.map((objective: string, index: number) => (
                  <li key={index} className="flex items-start space-x-2 text-sm text-gray-700">
                    <span className="text-primary mt-1">•</span>
                    <span>{objective}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Goals */}
          {goals.length > 0 && (
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Goals</h4>
              <ul className="space-y-1">
                {goals.map((goal: string, index: number) => (
                  <li key={index} className="flex items-start space-x-2 text-sm text-gray-700">
                    <span className="text-green-600 mt-1">•</span>
                    <span>{goal}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Tags */}
          {tags.length > 0 && (
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Tags</h4>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag: string, index: number) => (
                  <Badge key={tag} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Dates */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Created</h4>
              <p className="text-sm text-gray-600">
                {formatDistanceToNow(new Date(project.createdAt), { addSuffix: true })}
              </p>
            </div>
            {project.dueDate && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Due Date</h4>
                <p className="text-sm text-gray-600">
                  {formatDistanceToNow(new Date(project.dueDate), { addSuffix: true })}
                </p>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function MyIdeas() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const { data: projects = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/projects", { search: searchQuery }],
    enabled: !!user,
  });

  // Filter projects created by the current user
  const myProjects = projects.filter((project: any) => project.sourceId === user?.id);

  const filteredProjects = myProjects.filter((project: any) => {
    const matchesSearch = project.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         project.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || project.status === statusFilter;
    const matchesPriority = priorityFilter === "all" || project.priority === priorityFilter;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const handleViewDetails = (project: any) => {
    setSelectedProject(project);
    setDetailsOpen(true);
  };

  const projectStats = {
    total: myProjects.length,
    ideas: myProjects.filter(p => p.status === "ideas").length,
    planning: myProjects.filter(p => p.status === "planning").length,
    inProgress: myProjects.filter(p => p.status === "in_progress").length,
    review: myProjects.filter(p => p.status === "review").length,
    completed: myProjects.filter(p => p.status === "completed").length,
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="text-sm text-gray-500 mt-2">Loading your ideas...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Ideas</h1>
          <p className="text-gray-600">Track your submitted ideas and their progress</p>
        </div>
        <Button className="crtv-button-primary">
          <Plus className="h-4 w-4 mr-2" />
          <a href="/submit-idea">Submit New Idea</a>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        <Card className="crtv-stat-card">
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{projectStats.total}</div>
              <p className="text-sm text-gray-600">Total Ideas</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="crtv-stat-card">
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{projectStats.ideas}</div>
              <p className="text-sm text-gray-600">Ideas</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="crtv-stat-card">
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{projectStats.planning}</div>
              <p className="text-sm text-gray-600">Planning</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="crtv-stat-card">
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{projectStats.inProgress}</div>
              <p className="text-sm text-gray-600">In Progress</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="crtv-stat-card">
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{projectStats.review}</div>
              <p className="text-sm text-gray-600">Review</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="crtv-stat-card">
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{projectStats.completed}</div>
              <p className="text-sm text-gray-600">Completed</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search your ideas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Filter className="h-4 w-4 text-gray-400" />
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="ideas">Ideas</SelectItem>
                    <SelectItem value="planning">Planning</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="review">Review</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priority</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Ideas Grid */}
      {filteredProjects.length === 0 ? (
        <Card className="p-12">
          <div className="text-center">
            <Lightbulb className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No ideas found</h3>
            <p className="text-gray-600 mb-4">
              {myProjects.length === 0 
                ? "You haven't submitted any ideas yet. Start by sharing your first concept!"
                : "No ideas match your current filters. Try adjusting your search criteria."
              }
            </p>
            <Button className="crtv-button-primary">
              <Plus className="h-4 w-4 mr-2" />
              <a href="/submit-idea">Submit Your First Idea</a>
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project: any) => (
            <IdeaCard
              key={project.id}
              project={project}
              onViewDetails={handleViewDetails}
            />
          ))}
        </div>
      )}

      {/* Details Dialog */}
      <IdeaDetailsDialog
        project={selectedProject}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
      />
    </div>
  );
}
