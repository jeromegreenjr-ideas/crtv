import { WebSocket } from 'ws';
import { EventEmitter } from 'events';
import type { User } from '@shared/schema';

interface NotificationData {
  id: string;
  userId: number;
  type: 'project_update' | 'task_assigned' | 'comment_added' | 'status_change' | 'system_alert';
  title: string;
  message: string;
  metadata?: Record<string, any>;
  timestamp: Date;
  read: boolean;
}

interface NotificationPreferences {
  email: boolean;
  realTime: boolean;
  categories: string[];
  quietHours?: {
    start: string;
    end: string;
  };
}

class NotificationService extends EventEmitter {
  private connections = new Map<number, WebSocket[]>();
  private notificationQueue = new Map<number, NotificationData[]>();
  private preferences = new Map<number, NotificationPreferences>();

  constructor() {
    super();
    this.setupEventHandlers();
  }

  // WebSocket connection management
  addConnection(userId: number, ws: WebSocket) {
    if (!this.connections.has(userId)) {
      this.connections.set(userId, []);
    }
    
    this.connections.get(userId)!.push(ws);
    
    // Send queued notifications
    this.sendQueuedNotifications(userId);
    
    // Handle connection close
    ws.on('close', () => {
      this.removeConnection(userId, ws);
    });
  }

  removeConnection(userId: number, ws: WebSocket) {
    const userConnections = this.connections.get(userId);
    if (userConnections) {
      const index = userConnections.indexOf(ws);
      if (index > -1) {
        userConnections.splice(index, 1);
      }
      
      if (userConnections.length === 0) {
        this.connections.delete(userId);
      }
    }
  }

  // Notification delivery
  async sendNotification(notification: Omit<NotificationData, 'id' | 'timestamp' | 'read'>) {
    const fullNotification: NotificationData = {
      ...notification,
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      read: false
    };

    // Check user preferences
    const userPrefs = this.preferences.get(notification.userId);
    if (userPrefs && !this.shouldSendNotification(fullNotification, userPrefs)) {
      return;
    }

    // Try real-time delivery first
    const delivered = await this.deliverRealTime(fullNotification);
    
    // Queue if not delivered
    if (!delivered) {
      this.queueNotification(fullNotification);
    }

    // Persist to database
    await this.persistNotification(fullNotification);
    
    // Emit event for other services
    this.emit('notification_sent', fullNotification);
  }

  private async deliverRealTime(notification: NotificationData): Promise<boolean> {
    const userConnections = this.connections.get(notification.userId);
    
    if (!userConnections || userConnections.length === 0) {
      return false;
    }

    const message = JSON.stringify({
      type: 'notification',
      data: notification
    });

    let delivered = false;
    
    // Send to all active connections
    userConnections.forEach(ws => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
        delivered = true;
      }
    });

    return delivered;
  }

  private queueNotification(notification: NotificationData) {
    if (!this.notificationQueue.has(notification.userId)) {
      this.notificationQueue.set(notification.userId, []);
    }
    
    this.notificationQueue.get(notification.userId)!.push(notification);
    
    // Limit queue size
    const queue = this.notificationQueue.get(notification.userId)!;
    if (queue.length > 50) {
      queue.shift(); // Remove oldest
    }
  }

  private sendQueuedNotifications(userId: number) {
    const queue = this.notificationQueue.get(userId);
    if (!queue || queue.length === 0) {
      return;
    }

    const userConnections = this.connections.get(userId);
    if (!userConnections || userConnections.length === 0) {
      return;
    }

    // Send all queued notifications
    queue.forEach(notification => {
      const message = JSON.stringify({
        type: 'notification',
        data: notification
      });

      userConnections.forEach(ws => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(message);
        }
      });
    });

    // Clear queue
    this.notificationQueue.delete(userId);
  }

  // Preference management
  setUserPreferences(userId: number, preferences: NotificationPreferences) {
    this.preferences.set(userId, preferences);
  }

  getUserPreferences(userId: number): NotificationPreferences {
    return this.preferences.get(userId) || {
      email: true,
      realTime: true,
      categories: ['project_update', 'task_assigned', 'comment_added', 'status_change']
    };
  }

  private shouldSendNotification(notification: NotificationData, preferences: NotificationPreferences): boolean {
    // Check if real-time notifications are enabled
    if (!preferences.realTime) {
      return false;
    }

    // Check category preferences
    if (!preferences.categories.includes(notification.type)) {
      return false;
    }

    // Check quiet hours
    if (preferences.quietHours) {
      const now = new Date();
      const currentTime = now.getHours().toString().padStart(2, '0') + ':' + 
                         now.getMinutes().toString().padStart(2, '0');
      
      if (currentTime >= preferences.quietHours.start && 
          currentTime <= preferences.quietHours.end) {
        return false;
      }
    }

    return true;
  }

  private async persistNotification(notification: NotificationData) {
    // TODO: Implement database persistence
    // This would save to the notifications table
    console.log('Persisting notification:', notification.id);
  }

  // Event handlers for cross-feature integration
  private setupEventHandlers() {
    // Project events
    this.on('project_created', (data: { projectId: number, stakeholderId: number, teamMembers: number[] }) => {
      // Notify team members
      data.teamMembers.forEach(userId => {
        this.sendNotification({
          userId,
          type: 'project_update',
          title: 'New Project Assigned',
          message: `You have been assigned to a new project`,
          metadata: { projectId: data.projectId }
        });
      });
    });

    // Task events
    this.on('task_assigned', (data: { taskId: number, assigneeId: number, projectName: string }) => {
      this.sendNotification({
        userId: data.assigneeId,
        type: 'task_assigned',
        title: 'New Task Assigned',
        message: `You have a new task in ${data.projectName}`,
        metadata: { taskId: data.taskId }
      });
    });

    // Status change events
    this.on('task_completed', (data: { taskId: number, projectManagerId: number, stakeholderId: number, taskName: string }) => {
      // Notify project manager
      this.sendNotification({
        userId: data.projectManagerId,
        type: 'status_change',
        title: 'Task Completed',
        message: `Task "${data.taskName}" has been completed`,
        metadata: { taskId: data.taskId }
      });

      // Notify stakeholder
      this.sendNotification({
        userId: data.stakeholderId,
        type: 'project_update',
        title: 'Progress Update',
        message: `A task in your project has been completed`,
        metadata: { taskId: data.taskId }
      });
    });

    // Comment events
    this.on('comment_added', (data: { commentId: number, projectId: number, authorId: number, recipientIds: number[] }) => {
      data.recipientIds.forEach(userId => {
        if (userId !== data.authorId) { // Don't notify the comment author
          this.sendNotification({
            userId,
            type: 'comment_added',
            title: 'New Comment',
            message: 'A new comment was added to your project',
            metadata: { commentId: data.commentId, projectId: data.projectId }
          });
        }
      });
    });
  }

  // Utility methods
  async markAsRead(userId: number, notificationId: string) {
    // TODO: Update database
    console.log(`Marking notification ${notificationId} as read for user ${userId}`);
  }

  async getUnreadCount(userId: number): Promise<number> {
    // TODO: Query database
    return 0;
  }

  async getUserNotifications(userId: number, limit = 50): Promise<NotificationData[]> {
    // TODO: Query database
    return [];
  }
}

export const notificationService = new NotificationService();
export type { NotificationData, NotificationPreferences };