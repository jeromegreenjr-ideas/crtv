import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Calendar,
  CheckSquare,
  Users,
  MessageSquare,
  Clock,
  AlertCircle,
  ArrowRight,
  BarChart3,
  Target,
  Activity
} from "lucide-react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";

interface ProjectManagerDashboardProps {
  user: any;
}

export function ProjectManagerDashboard({ user }: ProjectManagerDashboardProps) {
  // Fetch PM-specific data
  const { data: projects = [] } = useQuery<any[]>({
    queryKey: ["/api/projects/assigned"],
    enabled: !!user,
  });

  const { data: tasks = [] } = useQuery<any[]>({
    queryKey: ["/api/tasks"],
    enabled: !!user,
  });

  const { data: meetings = [] } = useQuery<any[]>({
    queryKey: ["/api/meetings/upcoming"],
    enabled: !!user,
  });

  const stats = {
    activeProjects: projects?.filter((p: any) => p.status === "in_progress").length || 0,
    tasksThisWeek: tasks?.filter((t: any) => t.dueThisWeek).length || 0,
    upcomingMeetings: meetings?.length || 0,
    teamMembers: 12, // This would be calculated
  };

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">
          Project Manager Dashboard
        </h1>
        <p className="text-gray-600 mt-2">Coordinate teams, track progress, and ensure delivery.</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Projects</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeProjects}</div>
            <p className="text-xs text-muted-foreground">In progress</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tasks This Week</CardTitle>
            <CheckSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.tasksThisWeek}</div>
            <p className="text-xs text-muted-foreground">To be completed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming Meetings</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.upcomingMeetings}</div>
            <p className="text-xs text-muted-foreground">This week</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Team Members</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.teamMembers}</div>
            <p className="text-xs text-muted-foreground">Across projects</p>
          </CardContent>
        </Card>
      </div>

      {/* Active Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Active Projects</CardTitle>
              <Link href="/projects">
                <Button variant="ghost" size="sm">
                  View All
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {projects?.slice(0, 4).map((project: any) => (
                <div
                  key={project.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex-1">
                    <h4 className="font-medium text-sm">{project.title}</h4>
                    <div className="flex items-center gap-3 mt-1">
                      <Badge variant="outline" className="text-xs">
                        {project.currentPhase}
                      </Badge>
                      <span className="text-xs text-gray-500">
                        {project.completedTasks}/{project.totalTasks} tasks
                      </span>
                    </div>
                  </div>
                  <div className="ml-3">
                    <Progress value={project.progress || 0} className="w-16" />
                  </div>
                </div>
              )) || (
                <div className="text-center py-6 text-gray-500">
                  <Target className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm">No active projects</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Meetings */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Upcoming Meetings</CardTitle>
              <Link href="/communication">
                <Button variant="ghost" size="sm">
                  View Calendar
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {meetings?.slice(0, 4).map((meeting: any) => (
                <div
                  key={meeting.id}
                  className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg"
                >
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Calendar className="h-5 w-5 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-sm">{meeting.title}</h4>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-gray-600 flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {meeting.time}
                      </span>
                      <span className="text-xs text-gray-600 flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {meeting.attendees} attendees
                      </span>
                    </div>
                  </div>
                </div>
              )) || (
                <div className="text-center py-6 text-gray-500">
                  <Calendar className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm">No upcoming meetings</p>
                  <Link href="/communication">
                    <Button variant="outline" size="sm" className="mt-3">
                      Schedule Meeting
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tasks Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Task Overview</CardTitle>
            <Link href="/task-manager">
              <Button variant="ghost" size="sm">
                Manage Tasks
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-yellow-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-yellow-900">Pending Review</h4>
                <Badge className="bg-yellow-200 text-yellow-900">{tasks?.filter((t: any) => t.status === "review").length || 0}</Badge>
              </div>
              <p className="text-sm text-yellow-700">Tasks awaiting your review</p>
            </div>

            <div className="bg-blue-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-blue-900">In Progress</h4>
                <Badge className="bg-blue-200 text-blue-900">{tasks?.filter((t: any) => t.status === "in_progress").length || 0}</Badge>
              </div>
              <p className="text-sm text-blue-700">Active tasks being worked on</p>
            </div>

            <div className="bg-red-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-red-900">Blocked</h4>
                <Badge className="bg-red-200 text-red-900">{tasks?.filter((t: any) => t.status === "blocked").length || 0}</Badge>
              </div>
              <p className="text-sm text-red-700">Tasks needing intervention</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <Link href="/task-manager">
              <Button variant="outline" className="w-full justify-start">
                <CheckSquare className="mr-2 h-4 w-4" />
                Assign Tasks
              </Button>
            </Link>
            <Link href="/communication">
              <Button variant="outline" className="w-full justify-start">
                <Calendar className="mr-2 h-4 w-4" />
                Schedule Meeting
              </Button>
            </Link>
            <Link href="/projects">
              <Button variant="outline" className="w-full justify-start">
                <BarChart3 className="mr-2 h-4 w-4" />
                View Reports
              </Button>
            </Link>
            <Link href="/task-manager">
              <Button variant="outline" className="w-full justify-start">
                <AlertCircle className="mr-2 h-4 w-4" />
                Review Blockers
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}