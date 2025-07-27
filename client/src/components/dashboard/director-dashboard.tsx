import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  BarChart3,
  Users,
  Lightbulb,
  TrendingUp,
  AlertCircle,
  Clock,
  CheckCircle,
  ArrowRight,
  Target,
  Activity
} from "lucide-react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";

interface DirectorDashboardProps {
  user: any;
}

export function DirectorDashboard({ user }: DirectorDashboardProps) {
  // Fetch director-specific data
  const { data: ideas = [] } = useQuery<any[]>({
    queryKey: ["/api/ideas"],
    enabled: !!user,
  });

  const { data: projects = [] } = useQuery<any[]>({
    queryKey: ["/api/projects"],
    enabled: !!user,
  });

  const stats = {
    activeIdeas: ideas?.filter((i: any) => i.status === "under_review").length || 0,
    totalProjects: projects?.length || 0,
    delayedPhases: 3, // This would be calculated
    teamEfficiency: 87, // This would be calculated
  };

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">
          Director Dashboard
        </h1>
        <p className="text-gray-600 mt-2">Oversee ideas, guide projects, and direct teams.</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ideas to Review</CardTitle>
            <Lightbulb className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeIdeas}</div>
            <p className="text-xs text-muted-foreground">Awaiting assessment</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Projects</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalProjects}</div>
            <p className="text-xs text-muted-foreground">In development</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Delayed Phases</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.delayedPhases}</div>
            <p className="text-xs text-muted-foreground">Need attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Team Efficiency</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.teamEfficiency}%</div>
            <Progress value={stats.teamEfficiency} className="mt-2" />
          </CardContent>
        </Card>
      </div>

      {/* Ideas Requiring Review */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Ideas Requiring Review</CardTitle>
            <Link href="/ideas">
              <Button variant="ghost" size="sm">
                View All
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {ideas?.filter((i: any) => i.status === "under_review").slice(0, 3).map((idea: any) => (
              <div
                key={idea.id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">{idea.title}</h3>
                  <p className="text-sm text-gray-600 mt-1 line-clamp-1">{idea.description}</p>
                  <div className="flex items-center gap-4 mt-2">
                    <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-300">
                      {idea.qualityScore || "Pending"} Quality Score
                    </Badge>
                    <span className="text-xs text-gray-500">
                      Submitted by {idea.stakeholderName}
                    </span>
                  </div>
                </div>
                <Button size="sm">Review</Button>
              </div>
            )) || (
              <div className="text-center py-8 text-gray-500">
                <Lightbulb className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p>No ideas pending review</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Project Phase Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Project Phase Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { phase: "Idea Inception", count: 5, color: "bg-violet-500" },
                { phase: "Brand Design", count: 8, color: "bg-blue-500" },
                { phase: "Campaign Dev", count: 12, color: "bg-green-500" },
                { phase: "Production", count: 6, color: "bg-yellow-500" },
                { phase: "Market Launch", count: 3, color: "bg-red-500" },
              ].map((item) => (
                <div key={item.phase} className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">{item.phase}</span>
                      <span className="text-sm text-gray-600">{item.count} projects</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`${item.color} h-2 rounded-full`}
                        style={{ width: `${(item.count / 34) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Team Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <Users className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium">Project Managers</p>
                    <p className="text-sm text-gray-600">4 active, 92% on-time</p>
                  </div>
                </div>
                <Badge variant="outline" className="bg-green-50 text-green-700">
                  Excellent
                </Badge>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <Users className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium">Producers</p>
                    <p className="text-sm text-gray-600">24 active, 87% productivity</p>
                  </div>
                </div>
                <Badge variant="outline" className="bg-blue-50 text-blue-700">
                  Good
                </Badge>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                    <AlertCircle className="h-5 w-5 text-yellow-600" />
                  </div>
                  <div>
                    <p className="font-medium">Bottlenecks</p>
                    <p className="text-sm text-gray-600">3 tasks blocked</p>
                  </div>
                </div>
                <Badge variant="outline" className="bg-yellow-50 text-yellow-700">
                  Needs Attention
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Link href="/ideas">
              <Button variant="outline" className="w-full justify-start">
                <Lightbulb className="mr-2 h-4 w-4" />
                Review Ideas
              </Button>
            </Link>
            <Link href="/projects">
              <Button variant="outline" className="w-full justify-start">
                <Target className="mr-2 h-4 w-4" />
                Project Overview
              </Button>
            </Link>
            <Link href="/reports">
              <Button variant="outline" className="w-full justify-start">
                <BarChart3 className="mr-2 h-4 w-4" />
                Generate Report
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}