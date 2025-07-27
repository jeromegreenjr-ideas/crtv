import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Users,
  TrendingUp,
  AlertCircle,
  BarChart3,
  Lightbulb,
  Star,
  ArrowRight,
  Target,
  CheckCircle,
  Activity
} from "lucide-react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";

interface HRDashboardProps {
  user: any;
}

export function HRDashboard({ user }: HRDashboardProps) {
  // Fetch HR-specific data
  const { data: personnel = [] } = useQuery<any[]>({
    queryKey: ["/api/users"],
    enabled: !!user,
  });

  const { data: evaluations = [] } = useQuery<any[]>({
    queryKey: ["/api/evaluations/recent"],
    enabled: !!user,
  });

  const { data: checkpoints = [] } = useQuery<any[]>({
    queryKey: ["/api/checkpoints"],
    enabled: !!user,
  });

  const stats = {
    totalPersonnel: personnel?.length || 0,
    activeProducers: personnel?.filter((p: any) => p.role === "producer" && p.active).length || 0,
    avgPerformance: 4.2, // This would be calculated
    pendingEvaluations: evaluations?.filter((e: any) => e.status === "pending").length || 0,
  };

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">
          HR Dashboard
        </h1>
        <p className="text-gray-600 mt-2">Monitor team performance, track evaluations, and ensure quality standards.</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Personnel</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalPersonnel}</div>
            <p className="text-xs text-muted-foreground">Active team members</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Producers</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeProducers}</div>
            <p className="text-xs text-muted-foreground">Currently working</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Performance</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold">{stats.avgPerformance}</span>
              <div className="flex">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-3 w-3 ${
                      star <= Math.floor(stats.avgPerformance)
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-gray-300"
                    }`}
                  />
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Reviews</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.pendingEvaluations}</div>
            <p className="text-xs text-muted-foreground">Awaiting evaluation</p>
          </CardContent>
        </Card>
      </div>

      {/* Team Performance Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Team Performance by Role</CardTitle>
              <Link href="/personnel">
                <Button variant="ghost" size="sm">
                  View All
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { role: "Directors", count: 3, performance: 4.5, trend: "up" },
                { role: "Project Managers", count: 5, performance: 4.3, trend: "up" },
                { role: "Designers", count: 8, performance: 4.2, trend: "stable" },
                { role: "Developers", count: 12, performance: 4.0, trend: "down" },
                { role: "Marketers", count: 6, performance: 4.4, trend: "up" },
              ].map((team) => (
                <div key={team.role} className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">{team.role}</span>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {team.count} members
                        </Badge>
                        {team.trend === "up" && <TrendingUp className="h-3 w-3 text-green-600" />}
                        {team.trend === "down" && <TrendingUp className="h-3 w-3 text-red-600 rotate-180" />}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Progress value={team.performance * 20} className="flex-1" />
                      <span className="text-xs text-gray-600">{team.performance}/5</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Checkpoint Feedback */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Checkpoint Feedback</CardTitle>
              <Link href="/checkpoints">
                <Button variant="ghost" size="sm">
                  View All
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {checkpoints?.slice(0, 5).map((checkpoint: any) => (
                <div
                  key={checkpoint.id}
                  className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-medium text-sm">{checkpoint.title}</h4>
                      <p className="text-xs text-gray-600 mt-1">{checkpoint.projectName}</p>
                      <div className="flex items-center gap-3 mt-2">
                        <Badge variant="outline" className="text-xs">
                          {checkpoint.feedbackCount} feedback items
                        </Badge>
                        <div className="flex items-center gap-1">
                          <Star className="h-3 w-3 text-yellow-500" />
                          <span className="text-xs">{checkpoint.avgRating}/5</span>
                        </div>
                      </div>
                    </div>
                    <Button size="sm" variant="ghost">Review</Button>
                  </div>
                </div>
              )) || (
                <div className="text-center py-6 text-gray-500">
                  <CheckCircle className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm">No recent checkpoint feedback</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quality Benchmarks */}
      <Card>
        <CardHeader>
          <CardTitle>Quality Benchmarks</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-3xl font-bold text-green-700">92%</div>
              <p className="text-sm text-green-600 mt-1">On-Time Delivery</p>
              <p className="text-xs text-gray-600 mt-2">↑ 5% from last month</p>
            </div>
            
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-3xl font-bold text-blue-700">87%</div>
              <p className="text-sm text-blue-600 mt-1">Quality Score</p>
              <p className="text-xs text-gray-600 mt-2">↑ 2% from last month</p>
            </div>
            
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-3xl font-bold text-purple-700">4.3</div>
              <p className="text-sm text-purple-600 mt-1">Avg Team Rating</p>
              <p className="text-xs text-gray-600 mt-2">Stable</p>
            </div>
            
            <div className="text-center p-4 bg-orange-50 rounded-lg">
              <div className="text-3xl font-bold text-orange-700">15%</div>
              <p className="text-sm text-orange-600 mt-1">Turnover Rate</p>
              <p className="text-xs text-gray-600 mt-2">↓ 3% from last quarter</p>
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
            <Link href="/personnel">
              <Button variant="outline" className="w-full justify-start">
                <Users className="mr-2 h-4 w-4" />
                Manage Personnel
              </Button>
            </Link>
            <Link href="/evaluations">
              <Button variant="outline" className="w-full justify-start">
                <BarChart3 className="mr-2 h-4 w-4" />
                Review Evaluations
              </Button>
            </Link>
            <Link href="/checkpoints">
              <Button variant="outline" className="w-full justify-start">
                <CheckCircle className="mr-2 h-4 w-4" />
                Checkpoint Feedback
              </Button>
            </Link>
            <Button variant="outline" className="w-full justify-start">
              <Target className="mr-2 h-4 w-4" />
              Generate Reports
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}