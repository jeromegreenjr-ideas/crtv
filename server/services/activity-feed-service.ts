import { storage } from '../storage-v2';
import { eventBus, type SystemEvent } from './event-bus';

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

interface ActivityFeedOptions {
  userId?: number;
  limit?: number;
  offset?: number;
  type?: string[];
  dateRange?: {
    start: Date;
    end: Date;
  };
}

class ActivityFeedService {
  private activities: ActivityItem[] = [];
  private readonly MAX_ACTIVITIES = 1000; // Keep last 1000 activities in memory

  constructor() {
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    // Listen to all system events and convert to activity items
    eventBus.on('system.event', this.handleSystemEvent.bind(this));
  }

  private async handleSystemEvent(event: SystemEvent): Promise<void> {
    try {
      const activity = await this.convertEventToActivity(event);
      if (activity) {
        this.addActivity(activity);
      }
    } catch (error) {
      console.error('Error processing system event for activity feed:', error);
    }
  }

  private async convertEventToActivity(event: SystemEvent): Promise<ActivityItem | null> {
    const timestamp = event.timestamp || new Date();
    const userId = 'userId' in event ? event.userId : ('authorId' in event ? event.authorId : 0);
    const baseActivity = {
      id: `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp,
      relatedUsers: [userId],
      metadata: event.metadata || {},
    };

    try {
      switch (event.type) {
        case 'project.created':
          const project = await storage.getProject(event.projectId);
          return {
            ...baseActivity,
            userId: event.userId,
            type: 'project',
            action: 'created',
            title: `New project created`,
            description: `Created project: ${project?.phaseTitle || 'Unknown Project'}`,
            metadata: { ...event.metadata, projectId: event.projectId },
            relatedUsers: project ? [event.userId] : [event.userId],
          };

        case 'project.completed':
          const completedProject = await storage.getProject(event.projectId);
          return {
            ...baseActivity,
            userId: event.userId,
            type: 'project',
            action: 'completed',
            title: `Project completed`,
            description: `Completed project: ${completedProject?.phaseTitle || 'Unknown Project'}`,
            metadata: { ...event.metadata, projectId: event.projectId },
          };

        case 'task.assigned':
          const task = await storage.getTask(event.taskId);
          const assignee = event.assigneeId ? await storage.getUser(event.assigneeId) : null;
          return {
            ...baseActivity,
            userId: event.userId,
            type: 'task',
            action: 'assigned',
            title: `Task assigned`,
            description: `Assigned "${task?.title || 'Unknown Task'}" to ${assignee?.firstName || 'Unknown User'}`,
            metadata: { ...event.metadata, taskId: event.taskId, assigneeId: event.assigneeId },
            relatedUsers: [event.userId, event.assigneeId].filter(Boolean) as number[],
          };

        case 'task.completed':
          const completedTask = await storage.getTask(event.taskId);
          return {
            ...baseActivity,
            userId: event.userId,
            type: 'task',
            action: 'completed',
            title: `Task completed`,
            description: `Completed task: ${completedTask?.title || 'Unknown Task'}`,
            metadata: { ...event.metadata, taskId: event.taskId },
          };

        case 'comment.added':
          return {
            ...baseActivity,
            userId: event.authorId,
            type: 'comment',
            action: 'added',
            title: `New comment added`,
            description: `Added comment on ${event.targetType}: ${event.targetId}`,
            metadata: { 
              ...event.metadata, 
              commentId: event.commentId, 
              targetType: event.targetType, 
              targetId: event.targetId 
            },
            relatedUsers: [event.authorId, ...(event.mentionedUsers || [])],
          };

        case 'assessment.completed':
          const user = await storage.getUser(event.userId);
          return {
            ...baseActivity,
            userId: event.userId,
            type: 'assessment',
            action: 'completed',
            title: `Assessment completed`,
            description: `${user?.firstName || 'User'} completed ${event.assessmentType} assessment`,
            metadata: { ...event.metadata, assessmentType: event.assessmentType },
          };

        default:
          return null;
      }
    } catch (error) {
      console.error('Error converting event to activity:', error);
      return null;
    }
  }

  private addActivity(activity: ActivityItem): void {
    this.activities.unshift(activity); // Add to beginning
    
    // Keep only the most recent activities
    if (this.activities.length > this.MAX_ACTIVITIES) {
      this.activities = this.activities.slice(0, this.MAX_ACTIVITIES);
    }
  }

  // Get activity feed for a user or global feed
  async getActivityFeed(options: ActivityFeedOptions = {}): Promise<{
    activities: ActivityItem[];
    hasMore: boolean;
    total: number;
  }> {
    const {
      userId,
      limit = 20,
      offset = 0,
      type,
      dateRange
    } = options;

    let filteredActivities = [...this.activities];

    // Filter by user (activities related to the user)
    if (userId) {
      filteredActivities = filteredActivities.filter(activity => 
        activity.userId === userId || activity.relatedUsers.includes(userId)
      );
    }

    // Filter by type
    if (type && type.length > 0) {
      filteredActivities = filteredActivities.filter(activity => 
        type.includes(activity.type)
      );
    }

    // Filter by date range
    if (dateRange) {
      filteredActivities = filteredActivities.filter(activity => 
        activity.timestamp >= dateRange.start && activity.timestamp <= dateRange.end
      );
    }

    // Sort by timestamp (newest first)
    filteredActivities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    const total = filteredActivities.length;
    const paginatedActivities = filteredActivities.slice(offset, offset + limit);

    return {
      activities: paginatedActivities,
      hasMore: offset + limit < total,
      total,
    };
  }

  // Get activity summary for dashboards
  async getActivitySummary(userId: number, days: number = 7): Promise<{
    totalActivities: number;
    projectsCreated: number;
    tasksCompleted: number;
    commentsAdded: number;
    assessmentsCompleted: number;
  }> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const { activities } = await this.getActivityFeed({
      userId,
      dateRange: { start: startDate, end: new Date() }
    });

    return {
      totalActivities: activities.length,
      projectsCreated: activities.filter(a => a.type === 'project' && a.action === 'created').length,
      tasksCompleted: activities.filter(a => a.type === 'task' && a.action === 'completed').length,
      commentsAdded: activities.filter(a => a.type === 'comment' && a.action === 'added').length,
      assessmentsCompleted: activities.filter(a => a.type === 'assessment' && a.action === 'completed').length,
    };
  }
}

export const activityFeedService = new ActivityFeedService();
export type { ActivityItem, ActivityFeedOptions };