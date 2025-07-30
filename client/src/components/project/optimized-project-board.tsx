import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { VirtualScroll } from '@/components/ui/virtual-scroll';
import { Progress } from '@/components/ui/progress';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { 
  MoreHorizontal, 
  Calendar, 
  Users, 
  CheckCircle2, 
  Clock,
  AlertTriangle,
  TrendingUp,
  Filter
} from 'lucide-react';

interface OptimizedProjectBoardProps {
  userId: string;
  userRole: string;
}

export function OptimizedProjectBoard({ userId, userRole }: OptimizedProjectBoardProps) {
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Optimized query that fetches all project data in a single request
  const { 
    data: projectsData, 
    isLoading, 
    error,
    refetch 
  } = useQuery({
    queryKey: ['/api/projects/optimized', userId],
    queryFn: async () => {
      const response = await apiRequest('GET', `/api/projects/optimized?userId=${userId}`);
      return response.json();
    },
    staleTime: 2 * 60 * 1000, // Cache for 2 minutes
    refetchOnWindowFocus: false
  });

  // Optimistic update mutation for task status changes
  const updateTaskStatusMutation = useMutation({
    mutationFn: async ({ taskId, status }: { taskId: number; status: string }) => {
      const response = await apiRequest('PATCH', `/api/tasks/${taskId}`, { status });
      return response.json();
    },
    onMutate: async ({ taskId, status }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['/api/projects/optimized', userId] });

      // Snapshot previous value
      const previousData = queryClient.getQueryData(['/api/projects/optimized', userId]);

      // Optimistically update
      queryClient.setQueryData(['/api/projects/optimized', userId], (old: any) => {
        if (!old) return old;
        
        return {
          ...old,
          projects: old.projects.map((project: any) => ({
            ...project,
            checkpoints: project.checkpoints.map((checkpoint: any) => ({
              ...checkpoint,
              tasks: checkpoint.tasks.map((task: any) => 
                task.id === taskId ? { ...task, status } : task
              )
            }))
          }))
        };
      });

      return { previousData };
    },
    onError: (err, variables, context) => {
      // Revert optimistic update on error
      if (context?.previousData) {
        queryClient.setQueryData(['/api/projects/optimized', userId], context.previousData);
      }
      
      toast({
        title: "Update Failed",
        description: "Failed to update task status. Please try again.",
        variant: "destructive",
      });
    },
    onSuccess: () => {
      toast({
        title: "Status Updated",
        description: "Task status updated successfully.",
      });
    },
    onSettled: () => {
      // Always refetch after mutation
      queryClient.invalidateQueries({ queryKey: ['/api/projects/optimized', userId] });
    }
  });

  const handleTaskStatusChange = (taskId: number, newStatus: string) => {
    updateTaskStatusMutation.mutate({ taskId, status: newStatus });
  };

  // Loading state with skeleton
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-24" />
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="p-6">
              <Skeleton className="h-6 w-3/4 mb-4" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-2/3 mb-4" />
              <Skeleton className="h-2 w-full mb-4" />
              <div className="flex justify-between">
                <Skeleton className="h-6 w-16" />
                <Skeleton className="h-6 w-20" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">Failed to Load Projects</h3>
        <p className="text-gray-600 mb-4">Unable to fetch project data. Please try again.</p>
        <Button onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  const projects = projectsData?.projects || [];
  const performance = projectsData?.performance;

  // Filter projects based on selected filter
  const filteredProjects = projects.filter((project: any) => {
    if (selectedFilter === 'all') return true;
    if (selectedFilter === 'active') return project.status === 'in_progress';
    if (selectedFilter === 'completed') return project.status === 'completed';
    if (selectedFilter === 'pending') return project.status === 'pending';
    return true;
  });

  // Calculate project statistics
  const getProjectProgress = (project: any) => {
    const totalTasks = project.checkpoints.reduce((acc: number, checkpoint: any) => 
      acc + checkpoint.tasks.length, 0);
    const completedTasks = project.checkpoints.reduce((acc: number, checkpoint: any) => 
      acc + checkpoint.tasks.filter((task: any) => task.status === 'completed').length, 0);
    
    return totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
  };

  const renderProjectCard = (project: any, index: number) => (
    <Card key={project.id} className="hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg font-semibold mb-1 line-clamp-1">
              {project.title}
            </CardTitle>
            <p className="text-sm text-gray-600 line-clamp-2">
              {project.description}
            </p>
          </div>
          <Button variant="ghost" size="sm">
            <MoreHorizontal className="w-4 h-4" />
          </Button>
        </div>
        
        <div className="flex items-center gap-2 mt-3">
          <Badge 
            variant={
              project.status === 'completed' ? 'default' :
              project.status === 'in_progress' ? 'secondary' : 'outline'
            }
          >
            {project.status.replace('_', ' ')}
          </Badge>
          {project.tags.slice(0, 2).map((tag: any) => (
            <Badge key={tag.id} variant="outline" className="text-xs">
              {tag.name}
            </Badge>
          ))}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Progress</span>
            <span className="font-medium">{Math.round(getProjectProgress(project))}%</span>
          </div>
          <Progress value={getProjectProgress(project)} className="h-2" />
        </div>
        
        {/* Project Stats */}
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="space-y-1">
            <div className="flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4 text-green-600 mr-1" />
              <span className="text-sm font-medium">
                {project.checkpoints.reduce((acc: number, cp: any) => 
                  acc + cp.tasks.filter((t: any) => t.status === 'completed').length, 0)}
              </span>
            </div>
            <p className="text-xs text-gray-600">Tasks Done</p>
          </div>
          
          <div className="space-y-1">
            <div className="flex items-center justify-center">
              <Clock className="w-4 h-4 text-orange-600 mr-1" />
              <span className="text-sm font-medium">{project.checkpoints.length}</span>
            </div>
            <p className="text-xs text-gray-600">Checkpoints</p>
          </div>
          
          <div className="space-y-1">
            <div className="flex items-center justify-center">
              <Users className="w-4 h-4 text-blue-600 mr-1" />
              <span className="text-sm font-medium">
                {new Set(project.checkpoints.flatMap((cp: any) => 
                  cp.tasks.map((t: any) => t.assignee?.id).filter(Boolean))).size}
              </span>
            </div>
            <p className="text-xs text-gray-600">Team</p>
          </div>
        </div>
        
        {/* Recent Activity */}
        <div className="border-t pt-3">
          <div className="text-xs text-gray-600 mb-2">Recent Activity</div>
          <div className="space-y-1">
            {project.checkpoints.slice(0, 2).map((checkpoint: any) => (
              <div key={checkpoint.id} className="text-xs text-gray-700 truncate">
                📌 {checkpoint.title}
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {/* Header with Performance Metrics */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Project Dashboard</h2>
          {performance && (
            <p className="text-sm text-gray-600">
              Loaded {projects.length} projects in {performance.queryCount} query
              {performance.loadTime && ` • Response time: ${Date.now() - performance.loadTime}ms`}
            </p>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          {/* Filter Options */}
          <select 
            value={selectedFilter}
            onChange={(e) => setSelectedFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
          >
            <option value="all">All Projects</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
          </select>
          
          {/* View Mode Toggle */}
          <Button
            variant={viewMode === 'grid' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('grid')}
          >
            Grid
          </Button>
          <Button
            variant={viewMode === 'list' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('list')}
          >
            List
          </Button>
        </div>
      </div>

      {/* Projects Display */}
      {filteredProjects.length === 0 ? (
        <div className="text-center py-12">
          <TrendingUp className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Projects Found</h3>
          <p className="text-gray-600">
            {selectedFilter === 'all' 
              ? "You don't have any projects yet. Create your first project to get started."
              : `No ${selectedFilter} projects found. Try a different filter.`
            }
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project: any, index: number) => 
            renderProjectCard(project, index)
          )}
        </div>
      ) : (
        <div className="border rounded-lg">
          <VirtualScroll
            items={filteredProjects}
            itemHeight={120}
            containerHeight={600}
            renderItem={(project, index) => (
              <div className="p-4 border-b last:border-b-0">
                {renderProjectCard(project, index)}
              </div>
            )}
          />
        </div>
      )}
    </div>
  );
}