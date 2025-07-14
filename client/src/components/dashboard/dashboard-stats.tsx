import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Columns3, Clock, CheckCircle, Users } from "lucide-react";

const statCards = [
  {
    title: "Active Projects",
    key: "activeProjects",
    icon: Columns3,
    color: "bg-blue-50 text-blue-600",
    change: "+2 from last week",
    changeColor: "text-green-600",
  },
  {
    title: "Pending Tasks",
    key: "pendingTasks",
    icon: Clock,
    color: "bg-yellow-50 text-yellow-600",
    change: "-6 from yesterday",
    changeColor: "text-red-600",
  },
  {
    title: "Completed This Week",
    key: "completedTasks",
    icon: CheckCircle,
    color: "bg-green-50 text-green-600",
    change: "+12 from last week",
    changeColor: "text-green-600",
  },
  {
    title: "Team Members",
    key: "teamMembers",
    icon: Users,
    color: "bg-purple-50 text-purple-600",
    change: "+1 new member",
    changeColor: "text-blue-600",
  },
];

export function DashboardStats() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card) => (
          <Card key={card.key} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-16 bg-gray-200 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {statCards.map((card) => {
        const Icon = card.icon;
        const value = stats?.[card.key] || 0;
        
        return (
          <Card key={card.key} className="shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-600">{card.title}</h3>
                <div className={`p-2 rounded-lg ${card.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <div className="text-2xl font-bold text-gray-900">{value}</div>
              <p className={`text-sm mt-1 ${card.changeColor}`}>{card.change}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
