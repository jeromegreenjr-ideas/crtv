import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  CheckCircle2, 
  Clock, 
  User, 
  FileText, 
  Calendar,
  Target,
  PlayCircle,
  PauseCircle,
  AlertCircle,
  Upload,
  TrendingUp,
  BarChart3
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { AssessmentResultsDashboard } from "@/components/producer/assessment-results-dashboard";

interface Task {
  id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  dueDate?: string;
  estimatedHours?: number;
  actualHours?: number;
  deliverables?: string;
  checkpointId: number;
  projectId: number;
  checkpoint?: {
    title: string;
    project?: {
      phaseTitle: string;
      stage: string;
    };
  };
}

const statusOptions = [
  { value: "assigned", label: "Assigned", color: "bg-blue-50 text-blue-700" },
  { value: "in_progress", label: "In Progress", color: "bg-yellow-50 text-yellow-700" },
  { value: "review", label: "Under Review", color: "bg-purple-50 text-purple-700" },
  { value: "completed", label: "Completed", color: "bg-green-50 text-green-700" },
  { value: "blocked", label: "Blocked", color: "bg-red-50 text-red-700" },
];

const priorityColors = {
  low: "border-l-gray-300",
  medium: "border-l-blue-500", 
  high: "border-l-orange-500",
  urgent: "border-l-red-500",
};

export default function ProducerDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [workNotes, setWorkNotes] = useState("");

  const { data: tasks = [], isLoading } = useQuery<Task[]>({
    queryKey: ["/api/tasks", user?.id],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/tasks?assignedTo=${user?.id}`);
      return await response.json();
    },
    enabled: !!user?.id,
  });

  // Fetch producer assessment data
  const { data: assessmentData } = useQuery({
    queryKey: ["/api/producer/assessment", user?.id],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/producer/assessment/${user?.id}`);
      return await response.json();
    },
    enabled: !!user?.id && user?.role === "producer",
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ taskId, updates }: { taskId: number; updates: any }) => {
      return await apiRequest("PATCH", `/api/tasks/${taskId}`, updates);
    },
    onSuccess: () => {
      toast({
        title: "Task Updated",
        description: "Task status has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", user?.id] });
      setSelectedTask(null);
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update task",
        variant: "destructive",
      });
    },
  });

  const handleStatusUpdate = (taskId: number, newStatus: string) => {
    const updates: any = { status: newStatus };
    
    if (newStatus === "in_progress") {
      updates.startedAt = new Date();
    } else if (newStatus === "completed") {
      updates.completedAt = new Date();
    }

    if (workNotes.trim()) {
      updates.workNotes = workNotes;
    }

    updateTaskMutation.mutate({ taskId, updates });
    setWorkNotes("");
  };

  const handleTimeLog = (taskId: number, hours: number) => {
    updateTaskMutation.mutate({
      taskId,
      updates: { actualHours: hours }
    });
  };

  const getTasksByStatus = (status: string) => {
    return tasks.filter((task: Task) => task.status === status);
  };

  const getStatusColor = (status: string) => {
    return statusOptions.find(opt => opt.value === status)?.color || "bg-gray-50 text-gray-700";
  };

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t: Task) => t.status === "completed").length;
  const inProgressTasks = tasks.filter((t: Task) => t.status === "in_progress").length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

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

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-lg p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Producer Dashboard
              </h1>
              <p className="text-gray-600">
                Manage your assigned tasks and track your progress across projects
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-green-600">{completionRate}%</div>
              <div className="text-sm text-gray-500">Completion Rate</div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Tasks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{totalTasks}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">In Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{inProgressTasks}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Completed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{completedTasks}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Success Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600">{completionRate}%</div>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Tabs defaultValue="tasks" className="w-full">
          <TabsList className="grid grid-cols-3 w-full max-w-md">
            <TabsTrigger value="tasks" className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Tasks
            </TabsTrigger>
            <TabsTrigger value="assessment" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Assessment
            </TabsTrigger>
            <TabsTrigger value="performance" className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Performance
            </TabsTrigger>
          </TabsList>

          {/* Tasks Tab */}
          <TabsContent value="tasks" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Task Lists */}
              <div className="lg:col-span-2 space-y-6">
                <Tabs defaultValue="all" className="w-full">
                  <TabsList className="grid grid-cols-4 w-full">
                    <TabsTrigger value="all">All Tasks ({totalTasks})</TabsTrigger>
                    <TabsTrigger value="assigned">Assigned ({getTasksByStatus("assigned").length})</TabsTrigger>
                    <TabsTrigger value="in_progress">Active ({inProgressTasks})</TabsTrigger>
                    <TabsTrigger value="review">Review ({getTasksByStatus("review").length})</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="all" className="space-y-4">
                    {tasks.map((task: Task) => (
                      <TaskCard 
                        key={task.id} 
                        task={task} 
                        onSelect={setSelectedTask}
                        isSelected={selectedTask?.id === task.id}
                      />
                    ))}
                  </TabsContent>
                  
                  {["assigned", "in_progress", "review"].map((status) => (
                    <TabsContent key={status} value={status} className="space-y-4">
                      {getTasksByStatus(status).map((task: Task) => (
                        <TaskCard 
                          key={task.id} 
                          task={task} 
                          onSelect={setSelectedTask}
                          isSelected={selectedTask?.id === task.id}
                        />
                      ))}
                    </TabsContent>
                  ))}
                </Tabs>
              </div>

          {/* Task Detail Panel */}
          <div className="space-y-6">
            {selectedTask ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{selectedTask.title}</CardTitle>
                  <CardDescription>{selectedTask.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Priority:</span>
                      <Badge className="ml-2" variant={selectedTask.priority === "high" ? "destructive" : "secondary"}>
                        {selectedTask.priority}
                      </Badge>
                    </div>
                    <div>
                      <span className="font-medium">Status:</span>
                      <Badge className={`ml-2 ${getStatusColor(selectedTask.status)}`}>
                        {selectedTask.status.replace("_", " ")}
                      </Badge>
                    </div>
                    {selectedTask.estimatedHours && (
                      <div>
                        <span className="font-medium">Est. Hours:</span>
                        <span className="ml-2">{selectedTask.estimatedHours}h</span>
                      </div>
                    )}
                    {selectedTask.actualHours !== undefined && (
                      <div>
                        <span className="font-medium">Actual Hours:</span>
                        <span className="ml-2">{selectedTask.actualHours}h</span>
                      </div>
                    )}
                  </div>

                  {selectedTask.deliverables && (
                    <div>
                      <span className="font-medium text-sm">Deliverables:</span>
                      <p className="text-sm text-gray-600 mt-1">{selectedTask.deliverables}</p>
                    </div>
                  )}

                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium">Update Status:</label>
                      <Select 
                        value={selectedTask.status} 
                        onValueChange={(value) => handleStatusUpdate(selectedTask.id, value)}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {statusOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-sm font-medium">Work Notes:</label>
                      <Textarea
                        value={workNotes}
                        onChange={(e) => setWorkNotes(e.target.value)}
                        placeholder="Add notes about your progress..."
                        className="mt-1"
                        rows={3}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatusUpdate(selectedTask.id, "in_progress")}
                        disabled={updateTaskMutation.isPending}
                      >
                        <PlayCircle className="h-4 w-4 mr-1" />
                        Start
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatusUpdate(selectedTask.id, "completed")}
                        disabled={updateTaskMutation.isPending}
                      >
                        <CheckCircle2 className="h-4 w-4 mr-1" />
                        Complete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-6 text-center">
                  <FileText className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                  <h3 className="font-medium text-gray-900 mb-2">Select a Task</h3>
                  <p className="text-sm text-gray-600">
                    Click on a task from the list to view details and update status
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" size="sm" className="w-full justify-start">
                  <Clock className="h-4 w-4 mr-2" />
                  Log Time
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start">
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Deliverable
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start">
                  <AlertCircle className="h-4 w-4 mr-2" />
                  Report Issue
                </Button>
              </CardContent>
            </Card>
              </div>
            </div>
          </TabsContent>

          {/* Assessment Tab */}
          <TabsContent value="assessment" className="space-y-6">
            <AssessmentResultsDashboard 
              assessmentData={assessmentData}
              currentProjects={tasks.filter((t: Task) => t.status === "in_progress" || t.status === "review")}
            />
          </TabsContent>

          {/* Performance Tab */}
          <TabsContent value="performance" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Performance Analytics</CardTitle>
                <CardDescription>Track your productivity and quality metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center text-gray-500 py-8">
                  <TrendingUp className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                  <p>Performance analytics coming soon</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function TaskCard({ 
  task, 
  onSelect, 
  isSelected 
}: { 
  task: Task; 
  onSelect: (task: Task) => void; 
  isSelected: boolean; 
}) {
  const statusOption = statusOptions.find(opt => opt.value === task.status);
  
  return (
    <Card 
      className={`cursor-pointer transition-all hover:shadow-md border-l-4 ${
        priorityColors[task.priority as keyof typeof priorityColors]
      } ${isSelected ? 'ring-2 ring-blue-500' : ''}`}
      onClick={() => onSelect(task)}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-base font-medium">{task.title}</CardTitle>
            <CardDescription className="text-sm mt-1">
              {task.checkpoint?.project?.phaseTitle} • {task.checkpoint?.title}
            </CardDescription>
          </div>
          <Badge className={statusOption?.color || "bg-gray-50 text-gray-700"}>
            {statusOption?.label || task.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center space-x-4">
            {task.priority && (
              <div className="flex items-center">
                <Target className="h-3 w-3 mr-1" />
                {task.priority}
              </div>
            )}
            {task.estimatedHours && (
              <div className="flex items-center">
                <Clock className="h-3 w-3 mr-1" />
                {task.estimatedHours}h
              </div>
            )}
          </div>
          {task.dueDate && (
            <div className="flex items-center">
              <Calendar className="h-3 w-3 mr-1" />
              {new Date(task.dueDate).toLocaleDateString()}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}