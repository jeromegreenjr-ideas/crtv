import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Activity, 
  FolderOpen, 
  CheckSquare, 
  MessageSquare, 
  TrendingUp,
  Clock,
  ArrowRight
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface ActivityItem {
  id: string;
  userId: number;
  type: 'project' | 'task' | 'comment' | 'user' | 'assessment';
  action: string;
  title: string;
  description: string;
  metadata: Record<string, any>;
  timestamp: Date;
  relatedUsers: number[];
}

interface ActivityResponse {
  activities: ActivityItem[];
  hasMore: boolean;
  total: number;
}

interface ActivitySummary {
  totalActivities: number;
  projectsCreated: number;
  tasksCompleted: number;
  commentsAdded: number;
  assessmentsCompleted: number;
}

const getActivityIcon = (type: string) => {
  switch (type) {
    case 'project': return <FolderOpen className="h-4 w-4" />;
    case 'task': return <CheckSquare className="h-4 w-4" />;
    case 'comment': return <MessageSquare className="h-4 w-4" />;
    case 'assessment': return <TrendingUp className="h-4 w-4" />;
    default: return <Activity className="h-4 w-4" />;
  }
};

const getActivityColor = (action: string) => {
  if (action === 'completed') return 'bg-green-100 text-green-800';
  if (action === 'created') return 'bg-blue-100 text-blue-800';
  if (action === 'assigned') return 'bg-purple-100 text-purple-800';
  return 'bg-gray-100 text-gray-800';
};

export function ActivityDashboardWidget() {
  // Fetch recent activity
  const { data: activityData, isLoading } = useQuery<ActivityResponse>({
    queryKey: ['/api/activity-feed', { limit: 5 }],
    queryFn: () => apiRequest('GET', '/api/activity-feed?limit=5').then(res => res.json()),
  });

  // Fetch activity summary
  const { data: summaryData } = useQuery<ActivitySummary>({
    queryKey: ['/api/activity-feed/summary'],
    queryFn: () => apiRequest('GET', '/api/activity-feed/summary').then(res => res.json()),
  });

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center space-x-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
            <span className="text-sm text-muted-foreground">Loading activity...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const activities = activityData?.activities || [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Activity className="h-5 w-5" />
            <span>Recent Activity</span>
          </div>
          <Button variant="ghost" size="sm" className="text-xs">
            View All
            <ArrowRight className="h-3 w-3 ml-1" />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {summaryData && (
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <div className="text-lg font-bold text-blue-600">{summaryData.projectsCreated}</div>
              <div className="text-xs text-blue-600">Projects Created</div>
            </div>
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <div className="text-lg font-bold text-green-600">{summaryData.tasksCompleted}</div>
              <div className="text-xs text-green-600">Tasks Completed</div>
            </div>
          </div>
        )}

        {activities.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No recent activity</p>
          </div>
        ) : (
          <div className="space-y-3">
            {activities.map((activity) => (
              <div key={activity.id} className="flex items-start space-x-3 p-2 rounded-md hover:bg-gray-50">
                <div className="flex-shrink-0 mt-1">
                  <div className="p-1.5 rounded-full bg-gray-100">
                    {getActivityIcon(activity.type)}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="font-medium text-sm truncate">{activity.title}</span>
                    <Badge variant="secondary" className={`text-xs ${getActivityColor(activity.action)}`}>
                      {activity.action}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mb-1 truncate">
                    {activity.description}
                  </p>
                  <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>{formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default ActivityDashboardWidget;