import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import ActivityDashboardWidget from "@/components/dashboard/activity-dashboard-widget";
import { 
  Lightbulb, 
  TrendingUp, 
  Users, 
  Calendar,
  ArrowRight,
  Plus,
  Clock,
  CheckCircle
} from "lucide-react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";

interface StakeholderDashboardProps {
  user: any;
}

export function StakeholderDashboard({ user }: StakeholderDashboardProps) {
  // Fetch stakeholder's ideas
  const { data: myIdeas = [] } = useQuery<any[]>({
    queryKey: ["/api/ideas/my-ideas"],
    enabled: !!user,
  });

  const stats = {
    totalIdeas: myIdeas?.length || 0,
    inDevelopment: myIdeas?.filter((idea: any) => idea.status === "in_development").length || 0,
    completed: myIdeas?.filter((idea: any) => idea.status === "completed").length || 0,
    avgProgress: 65, // This would be calculated from actual data
  };

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">
          Welcome back, {user.firstName || user.email}!
        </h1>
        <p className="text-gray-600 mt-2">Track your ideas and their development progress.</p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
        <Link href="/submit-idea">
          <Button className="w-full h-auto py-4 flex flex-col items-center gap-2 bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700">
            <Plus className="h-5 w-5" />
            <span>Submit New Idea</span>
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Ideas</CardTitle>
            <Lightbulb className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalIdeas}</div>
            <p className="text-xs text-muted-foreground">Ideas submitted</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Development</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.inDevelopment}</div>
            <p className="text-xs text-muted-foreground">Active projects</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.completed}</div>
            <p className="text-xs text-muted-foreground">Delivered ideas</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Progress</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgProgress}%</div>
            <Progress value={stats.avgProgress} className="mt-2" />
          </CardContent>
        </Card>
      </div>

      {/* Recent Ideas & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Your Recent Ideas</CardTitle>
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
            {myIdeas?.slice(0, 5).map((idea: any) => (
              <div
                key={idea.id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">{idea.title}</h3>
                  <p className="text-sm text-gray-600 mt-1 line-clamp-1">{idea.description}</p>
                  <div className="flex items-center gap-4 mt-2">
                    <Badge variant="secondary">{idea.status}</Badge>
                    <span className="text-xs text-gray-500">
                      {idea.assignedDirector && (
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          Director: {idea.assignedDirector}
                        </span>
                      )}
                    </span>
                  </div>
                </div>
                <div className="ml-4">
                  <Progress value={idea.progress || 0} className="w-20" />
                </div>
              </div>
            )) || (
              <div className="text-center py-8 text-gray-500">
                <Lightbulb className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p>No ideas submitted yet</p>
                <Link href="/submit-idea">
                  <Button variant="outline" size="sm" className="mt-3">
                    Submit Your First Idea
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </CardContent>
          </Card>
        </div>

        {/* Activity Feed Widget */}
        <div>
          <ActivityDashboardWidget />
        </div>
      </div>

      {/* Next Steps */}
      <Card>
        <CardHeader>
          <CardTitle>What's Next?</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-medium text-blue-600">1</span>
              </div>
              <div>
                <h4 className="font-medium">Submit an Idea</h4>
                <p className="text-sm text-gray-600">Share your vision or business objective</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-medium text-blue-600">2</span>
              </div>
              <div>
                <h4 className="font-medium">AI Assessment</h4>
                <p className="text-sm text-gray-600">Our system evaluates and structures your idea</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-medium text-blue-600">3</span>
              </div>
              <div>
                <h4 className="font-medium">Track Progress</h4>
                <p className="text-sm text-gray-600">Monitor development through all 5 CRTV phases</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}