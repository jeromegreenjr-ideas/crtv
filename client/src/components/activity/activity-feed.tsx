import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Activity, 
  FolderOpen, 
  CheckSquare, 
  MessageSquare, 
  User,
  Calendar,
  Clock,
  TrendingUp,
  Filter
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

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

const getActivityIcon = (type: string, action: string) => {
  switch (type) {
    case 'project':
      return <FolderOpen className="h-4 w-4" />;
    case 'task':
      return <CheckSquare className="h-4 w-4" />;
    case 'comment':
      return <MessageSquare className="h-4 w-4" />;
    case 'user':
      return <User className="h-4 w-4" />;
    case 'assessment':
      return <TrendingUp className="h-4 w-4" />;
    default:
      return <Activity className="h-4 w-4" />;
  }
};

const getActivityColor = (type: string, action: string) => {
  if (action === 'completed') return 'bg-green-100 text-green-800';
  if (action === 'created') return 'bg-blue-100 text-blue-800';
  if (action === 'assigned') return 'bg-purple-100 text-purple-800';
  if (action === 'added') return 'bg-yellow-100 text-yellow-800';
  
  switch (type) {
    case 'project': return 'bg-blue-100 text-blue-800';
    case 'task': return 'bg-green-100 text-green-800';
    case 'comment': return 'bg-yellow-100 text-yellow-800';
    case 'user': return 'bg-purple-100 text-purple-800';
    case 'assessment': return 'bg-orange-100 text-orange-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};

interface ActivityFeedProps {
  global?: boolean;
  compact?: boolean;
  limit?: number;
}

export function ActivityFeed({ global = false, compact = false, limit = 20 }: ActivityFeedProps) {
  const [selectedType, setSelectedType] = useState<string>('all');

  // Fetch activity feed
  const { data: activityData, isLoading: activitiesLoading } = useQuery<ActivityResponse>({
    queryKey: ['/api/activity-feed', global, selectedType, limit],
    queryFn: () => {
      const params = new URLSearchParams({
        global: global.toString(),
        limit: limit.toString(),
      });
      
      if (selectedType !== 'all') {
        params.append('type', selectedType);
      }
      
      return apiRequest('GET', `/api/activity-feed?${params}`).then(res => res.json());
    },
  });

  // Fetch activity summary (only for personal view)
  const { data: summaryData } = useQuery<ActivitySummary>({
    queryKey: ['/api/activity-feed/summary'],
    queryFn: () => apiRequest('GET', '/api/activity-feed/summary').then(res => res.json()),
    enabled: !global,
  });

  if (activitiesLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center space-x-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
            <span className="text-sm text-muted-foreground">Loading activities...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const activities = activityData?.activities || [];

  return (
    <div className="space-y-4">
      {!global && summaryData && !compact && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <TrendingUp className="h-5 w-5" />
              <span>Activity Summary (7 days)</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{summaryData.totalActivities}</div>
                <div className="text-sm text-muted-foreground">Total Activities</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{summaryData.projectsCreated}</div>
                <div className="text-sm text-muted-foreground">Projects Created</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{summaryData.tasksCompleted}</div>
                <div className="text-sm text-muted-foreground">Tasks Completed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">{summaryData.commentsAdded}</div>
                <div className="text-sm text-muted-foreground">Comments Added</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{summaryData.assessmentsCompleted}</div>
                <div className="text-sm text-muted-foreground">Assessments</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-2">
              <Activity className="h-5 w-5" />
              <span>{global ? 'Team Activity' : 'My Activity'}</span>
            </CardTitle>
            {!compact && (
              <Tabs value={selectedType} onValueChange={setSelectedType} className="w-auto">
                <TabsList className="grid grid-cols-6 w-fit">
                  <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
                  <TabsTrigger value="project" className="text-xs">Projects</TabsTrigger>
                  <TabsTrigger value="task" className="text-xs">Tasks</TabsTrigger>
                  <TabsTrigger value="comment" className="text-xs">Comments</TabsTrigger>
                  <TabsTrigger value="user" className="text-xs">Users</TabsTrigger>
                  <TabsTrigger value="assessment" className="text-xs">Assessments</TabsTrigger>
                </TabsList>
              </Tabs>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {activities.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No activities found</p>
              <p className="text-sm">Activities will appear here as you work on projects</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activities.map((activity) => (
                <div key={activity.id} className="flex items-start space-x-3 pb-4 border-b border-gray-100 last:border-b-0">
                  <div className="flex-shrink-0 mt-1">
                    <div className="p-2 rounded-full bg-gray-100">
                      {getActivityIcon(activity.type, activity.action)}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="font-medium text-sm">{activity.title}</span>
                      <Badge variant="secondary" className={getActivityColor(activity.type, activity.action)}>
                        {activity.action}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      {activity.description}
                    </p>
                    <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                      <div className="flex items-center space-x-1">
                        <Clock className="h-3 w-3" />
                        <span>{formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-3 w-3" />
                        <span>{format(new Date(activity.timestamp), 'MMM d, HH:mm')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
              {activityData?.hasMore && (
                <div className="text-center pt-4">
                  <Button variant="outline" size="sm">
                    Load More Activities
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default ActivityFeed;