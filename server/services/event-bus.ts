import { EventEmitter } from 'events';
import { notificationService } from './notification-service';
import { storage } from '../storage-v2';

// Event types for cross-feature integration
export interface ProjectEvent {
  type: 'project.created' | 'project.updated' | 'project.completed' | 'project.status_changed';
  projectId: number;
  userId: number;
  metadata?: Record<string, any>;
  timestamp?: Date;
}

export interface TaskEvent {
  type: 'task.created' | 'task.assigned' | 'task.completed' | 'task.updated' | 'task.overdue';
  taskId: number;
  assigneeId?: number;
  projectId?: number;
  userId: number;
  metadata?: Record<string, any>;
  timestamp?: Date;
}

export interface CommentEvent {
  type: 'comment.added' | 'comment.mentioned' | 'comment.replied';
  commentId: number;
  parentId?: number;
  authorId: number;
  targetType: 'project' | 'task' | 'idea';
  targetId: number;
  mentionedUsers?: number[];
  metadata?: Record<string, any>;
  timestamp?: Date;
}

export interface UserEvent {
  type: 'user.joined' | 'user.role_changed' | 'user.status_updated';
  userId: number;
  metadata?: Record<string, any>;
  timestamp?: Date;
}

export interface AssessmentEvent {
  type: 'assessment.completed' | 'assessment.updated' | 'skill.tier_changed';
  userId: number;
  assessmentType: 'producer_skill' | 'idea_quality';
  metadata?: Record<string, any>;
  timestamp?: Date;
}

export type SystemEvent = ProjectEvent | TaskEvent | CommentEvent | UserEvent | AssessmentEvent;

class EventBusService extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(50); // Increase limit for multiple subscribers
    this.setupDefaultListeners();
  }

  // Emit an event across the system
  emitEvent(event: SystemEvent): void {
    const eventWithTimestamp = {
      ...event,
      timestamp: event.timestamp || new Date()
    };

    console.log(`[EventBus] Emitting event: ${event.type}`, eventWithTimestamp);
    
    // Emit the specific event
    this.emit(event.type, eventWithTimestamp);
    
    // Emit a general system event for global listeners
    this.emit('system.event', eventWithTimestamp);
  }

  // Setup default event listeners for common integrations
  private setupDefaultListeners(): void {
    // Project events
    this.on('project.created', this.handleProjectCreated.bind(this));
    this.on('project.completed', this.handleProjectCompleted.bind(this));
    this.on('project.status_changed', this.handleProjectStatusChanged.bind(this));

    // Task events
    this.on('task.assigned', this.handleTaskAssigned.bind(this));
    this.on('task.completed', this.handleTaskCompleted.bind(this));
    this.on('task.overdue', this.handleTaskOverdue.bind(this));

    // Comment events
    this.on('comment.added', this.handleCommentAdded.bind(this));
    this.on('comment.mentioned', this.handleUserMentioned.bind(this));

    // Assessment events
    this.on('assessment.completed', this.handleAssessmentCompleted.bind(this));
    this.on('skill.tier_changed', this.handleSkillTierChanged.bind(this));

    // User events
    this.on('user.joined', this.handleUserJoined.bind(this));
  }

  // Event handlers for automatic notifications and actions
  private async handleProjectCreated(event: ProjectEvent): Promise<void> {
    try {
      const project = await storage.getProject(event.projectId);
      if (!project) return;

      // Notify project stakeholder
      await notificationService.sendNotification({
        userId: event.userId,
        type: 'project_update',
        title: 'New Project Created',
        message: `Project "${project.title}" has been created and is ready for execution.`,
        metadata: {
          projectId: event.projectId,
          action: 'created'
        }
      });

      // Notify assigned team members
      const assignments = await storage.getProjectAssignments(event.projectId);
      for (const assignment of assignments) {
        if (assignment.userId !== event.userId) {
          await notificationService.sendNotification({
            userId: assignment.userId,
            type: 'project_update',
            title: 'Project Assignment',
            message: `You've been assigned to project "${project.title}".`,
            metadata: {
              projectId: event.projectId,
              action: 'assigned'
            }
          });
        }
      }
    } catch (error) {
      console.error('Error handling project created event:', error);
    }
  }

  private async handleProjectCompleted(event: ProjectEvent): Promise<void> {
    try {
      const project = await storage.getProject(event.projectId);
      if (!project) return;

      // Notify stakeholder of completion
      await notificationService.sendNotification({
        userId: project.stakeholderId || event.userId,
        type: 'project_update',
        title: 'Project Completed',
        message: `Project "${project.title}" has been completed successfully!`,
        metadata: {
          projectId: event.projectId,
          action: 'completed'
        }
      });

      // Trigger follow-up actions
      this.emitEvent({
        type: 'project.status_changed',
        projectId: event.projectId,
        userId: event.userId,
        metadata: { newStatus: 'completed', ...event.metadata }
      });
    } catch (error) {
      console.error('Error handling project completed event:', error);
    }
  }

  private async handleProjectStatusChanged(event: ProjectEvent): Promise<void> {
    try {
      const project = await storage.getProject(event.projectId);
      if (!project) return;

      const newStatus = event.metadata?.newStatus;
      const oldStatus = event.metadata?.oldStatus;

      if (newStatus && newStatus !== oldStatus) {
        // Notify relevant stakeholders
        const stakeholders = await this.getProjectStakeholders(event.projectId);
        
        for (const stakeholderId of stakeholders) {
          await notificationService.sendNotification({
            userId: stakeholderId,
            type: 'status_change',
            title: 'Project Status Update',
            message: `Project "${project.title}" status changed from ${oldStatus} to ${newStatus}.`,
            metadata: {
              projectId: event.projectId,
              newStatus,
              oldStatus
            }
          });
        }
      }
    } catch (error) {
      console.error('Error handling project status changed event:', error);
    }
  }

  private async handleTaskAssigned(event: TaskEvent): Promise<void> {
    try {
      if (!event.assigneeId) return;

      const task = await storage.getTask(event.taskId);
      if (!task) return;

      await notificationService.sendNotification({
        userId: event.assigneeId,
        type: 'task_assigned',
        title: 'New Task Assignment',
        message: `You've been assigned the task: "${task.title}".`,
        metadata: {
          taskId: event.taskId,
          projectId: event.projectId,
          action: 'assigned'
        }
      });
    } catch (error) {
      console.error('Error handling task assigned event:', error);
    }
  }

  private async handleTaskCompleted(event: TaskEvent): Promise<void> {
    try {
      const task = await storage.getTask(event.taskId);
      if (!task) return;

      // Notify project manager or stakeholder
      if (event.projectId) {
        const project = await storage.getProject(event.projectId);
        if (project && project.stakeholderId) {
          await notificationService.sendNotification({
            userId: project.stakeholderId,
            type: 'task_assigned',
            title: 'Task Completed',
            message: `Task "${task.title}" has been completed.`,
            metadata: {
              taskId: event.taskId,
              projectId: event.projectId,
              action: 'completed'
            }
          });
        }
      }

      // Check if this completion triggers project milestone
      this.checkProjectMilestones(event.projectId || task.projectId);
    } catch (error) {
      console.error('Error handling task completed event:', error);
    }
  }

  private async handleTaskOverdue(event: TaskEvent): Promise<void> {
    try {
      const task = await storage.getTask(event.taskId);
      if (!task) return;

      // Notify assignee
      if (task.assigneeId) {
        await notificationService.sendNotification({
          userId: task.assigneeId,
          type: 'task_assigned',
          title: 'Task Overdue',
          message: `Task "${task.title}" is now overdue.`,
          metadata: {
            taskId: event.taskId,
            action: 'overdue',
            priority: 'high'
          }
        });
      }

      // Notify project manager
      if (event.projectId) {
        const project = await storage.getProject(event.projectId);
        if (project && project.stakeholderId) {
          await notificationService.sendNotification({
            userId: project.stakeholderId,
            type: 'task_assigned',
            title: 'Team Task Overdue',
            message: `Task "${task.title}" in project "${project.title}" is overdue.`,
            metadata: {
              taskId: event.taskId,
              projectId: event.projectId,
              action: 'overdue'
            }
          });
        }
      }
    } catch (error) {
      console.error('Error handling task overdue event:', error);
    }
  }

  private async handleCommentAdded(event: CommentEvent): Promise<void> {
    try {
      // Get comment details
      const comment = await storage.getComment(event.commentId);
      if (!comment) return;

      // Notify relevant users based on target type
      const notificationTargets = await this.getCommentNotificationTargets(event);
      
      for (const userId of notificationTargets) {
        if (userId !== event.authorId) { // Don't notify the comment author
          await notificationService.sendNotification({
            userId,
            type: 'comment_added',
            title: 'New Comment',
            message: `New comment on ${event.targetType}: "${comment.content?.substring(0, 100)}..."`,
            metadata: {
              commentId: event.commentId,
              targetType: event.targetType,
              targetId: event.targetId,
              authorId: event.authorId
            }
          });
        }
      }
    } catch (error) {
      console.error('Error handling comment added event:', error);
    }
  }

  private async handleUserMentioned(event: CommentEvent): Promise<void> {
    try {
      if (!event.mentionedUsers?.length) return;

      const comment = await storage.getComment(event.commentId);
      if (!comment) return;

      // Notify each mentioned user
      for (const userId of event.mentionedUsers) {
        await notificationService.sendNotification({
          userId,
          type: 'comment_added',
          title: 'You were mentioned',
          message: `You were mentioned in a comment: "${comment.content?.substring(0, 100)}..."`,
          metadata: {
            commentId: event.commentId,
            targetType: event.targetType,
            targetId: event.targetId,
            authorId: event.authorId,
            mention: true
          }
        });
      }
    } catch (error) {
      console.error('Error handling user mentioned event:', error);
    }
  }

  private async handleAssessmentCompleted(event: AssessmentEvent): Promise<void> {
    try {
      await notificationService.sendNotification({
        userId: event.userId,
        type: 'system_alert',
        title: 'Assessment Completed',
        message: `Your ${event.assessmentType.replace('_', ' ')} assessment has been completed.`,
        metadata: {
          assessmentType: event.assessmentType,
          ...event.metadata
        }
      });
    } catch (error) {
      console.error('Error handling assessment completed event:', error);
    }
  }

  private async handleSkillTierChanged(event: AssessmentEvent): Promise<void> {
    try {
      const newTier = event.metadata?.newTier;
      const oldTier = event.metadata?.oldTier;

      if (newTier && newTier !== oldTier) {
        await notificationService.sendNotification({
          userId: event.userId,
          type: 'system_alert',
          title: 'Skill Tier Updated',
          message: `Your skill tier has been updated from ${oldTier} to ${newTier}.`,
          metadata: {
            newTier,
            oldTier,
            ...event.metadata
          }
        });
      }
    } catch (error) {
      console.error('Error handling skill tier changed event:', error);
    }
  }

  private async handleUserJoined(event: UserEvent): Promise<void> {
    try {
      // Send welcome notification
      await notificationService.sendNotification({
        userId: event.userId,
        type: 'system_alert',
        title: 'Welcome to CRTV Studio!',
        message: 'Welcome aboard! Get started by exploring your dashboard and setting up your profile.',
        metadata: {
          action: 'welcome',
          ...event.metadata
        }
      });
    } catch (error) {
      console.error('Error handling user joined event:', error);
    }
  }

  // Helper methods
  private async getProjectStakeholders(projectId: number): Promise<number[]> {
    try {
      const assignments = await storage.getProjectAssignments(projectId);
      const project = await storage.getProject(projectId);
      
      const stakeholders = new Set<number>();
      
      if (project?.stakeholderId) {
        stakeholders.add(project.stakeholderId);
      }
      
      assignments.forEach(assignment => {
        stakeholders.add(assignment.userId);
      });
      
      return Array.from(stakeholders);
    } catch (error) {
      console.error('Error getting project stakeholders:', error);
      return [];
    }
  }

  private async getCommentNotificationTargets(event: CommentEvent): Promise<number[]> {
    const targets = new Set<number>();
    
    try {
      // Add target owner
      if (event.targetType === 'project') {
        const project = await storage.getProject(event.targetId);
        if (project?.stakeholderId) {
          targets.add(project.stakeholderId);
        }
      } else if (event.targetType === 'task') {
        const task = await storage.getTask(event.targetId);
        if (task?.assigneeId) {
          targets.add(task.assigneeId);
        }
      }

      // Add mentioned users
      if (event.mentionedUsers) {
        event.mentionedUsers.forEach(userId => targets.add(userId));
      }

      return Array.from(targets);
    } catch (error) {
      console.error('Error getting comment notification targets:', error);
      return [];
    }
  }

  private async checkProjectMilestones(projectId?: number): Promise<void> {
    if (!projectId) return;

    try {
      const project = await storage.getProject(projectId);
      const tasks = await storage.getTasksByProject(projectId);
      
      if (!project || !tasks.length) return;

      const completedTasks = tasks.filter(task => task.status === 'completed');
      const completionPercentage = (completedTasks.length / tasks.length) * 100;

      // Check for milestone achievements
      const milestones = [25, 50, 75, 100];
      const previousPercentage = project.progress || 0;

      for (const milestone of milestones) {
        if (completionPercentage >= milestone && previousPercentage < milestone) {
          this.emitEvent({
            type: 'project.status_changed',
            projectId,
            userId: project.stakeholderId || 0,
            metadata: {
              milestone,
              completionPercentage,
              action: 'milestone_reached'
            }
          });
        }
      }
    } catch (error) {
      console.error('Error checking project milestones:', error);
    }
  }
}

// Export singleton instance
export const eventBus = new EventBusService();

// Export convenience functions for common events
export const emitProjectEvent = (event: ProjectEvent) => eventBus.emitEvent(event);
export const emitTaskEvent = (event: TaskEvent) => eventBus.emitEvent(event);
export const emitCommentEvent = (event: CommentEvent) => eventBus.emitEvent(event);
export const emitUserEvent = (event: UserEvent) => eventBus.emitEvent(event);
export const emitAssessmentEvent = (event: AssessmentEvent) => eventBus.emitEvent(event);