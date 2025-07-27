import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ProjectCard } from "./project-card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import type { Project } from "@shared/schema";

const columns = [
  { id: "submitted", title: "Submitted", color: "bg-gray-50" },
  { id: "approved", title: "Approved", color: "bg-yellow-50" },
  { id: "in_progress", title: "In Progress", color: "bg-blue-50" },
  { id: "review", title: "Review", color: "bg-orange-50" },
  { id: "completed", title: "Completed", color: "bg-green-50" },
];

export function ProjectBoard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: projects = [], isLoading } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  const updateProjectMutation = useMutation({
    mutationFn: async ({ projectId, status }: { projectId: number; status: string }) => {
      if (!projectId || isNaN(projectId)) {
        throw new Error('Invalid project ID');
      }
      await apiRequest("PATCH", `/api/projects/${projectId}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Success",
        description: "Project status updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update project status",
        variant: "destructive",
      });
    },
  });

  const handleStatusChange = (projectId: number, newStatus: string) => {
    if (!projectId || isNaN(projectId)) {
      toast({
        title: "Error",
        description: "Invalid project ID",
        variant: "destructive",
      });
      return;
    }
    updateProjectMutation.mutate({ projectId, status: newStatus });
  };

  const getProjectsByStatus = (status: string) => {
    return projects.filter((project: Project) => project.status === status);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="text-sm text-gray-500 mt-2">Loading projects...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container-grid responsive-padding">
      <div className="flex items-center justify-between section-spacing">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2 text-readable">Project Board</h1>
          <p className="text-gray-600 text-lg">Manage projects through their lifecycle</p>
        </div>
        <Button className="bg-primary hover:bg-primary/90 touch-target">
          <Plus className="h-4 w-4 mr-2" />
          Add Project
        </Button>
      </div>

      <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 md:gap-6 min-w-[1200px] lg:min-w-0">
          {columns.map((column) => {
            const columnProjects = getProjectsByStatus(column.id);
            
            return (
              <div key={column.id} className={`${column.color} rounded-xl card-comfortable h-fit min-h-[200px]`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-900 flex items-center">
                    <div className="w-2 h-2 bg-gray-400 rounded-full mr-2"></div>
                    {column.title}
                  </h3>
                  <span className="text-sm text-gray-500 font-medium">{columnProjects.length}</span>
                </div>
                
                <div className="space-y-3">
                  {columnProjects.map((project: Project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      onStatusChange={handleStatusChange}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
