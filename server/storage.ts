import {
  users,
  projects,
  tasks,
  comments,
  onboardingProgress,
  notifications,
  type User,
  type UpsertUser,
  type Project,
  type InsertProject,
  type Task,
  type InsertTask,
  type Comment,
  type InsertComment,
  type OnboardingProgress,
  type InsertOnboardingProgress,
  type Notification,
  type InsertNotification,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, desc, ilike } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Project operations
  getProjects(userId?: string, status?: string): Promise<Project[]>;
  getProject(id: number): Promise<Project | undefined>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: number, project: Partial<InsertProject>): Promise<Project>;
  deleteProject(id: number): Promise<void>;
  
  // Task operations
  getTasks(projectId?: number, assignedTo?: string): Promise<Task[]>;
  getTask(id: number): Promise<Task | undefined>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: number, task: Partial<InsertTask>): Promise<Task>;
  deleteTask(id: number): Promise<void>;
  
  // Comment operations
  getComments(projectId?: number, taskId?: number): Promise<Comment[]>;
  createComment(comment: InsertComment): Promise<Comment>;
  updateComment(id: number, comment: Partial<InsertComment>): Promise<Comment>;
  deleteComment(id: number): Promise<void>;
  
  // Onboarding operations
  getOnboardingProgress(userId: string, projectId?: number): Promise<OnboardingProgress[]>;
  createOnboardingProgress(progress: InsertOnboardingProgress): Promise<OnboardingProgress>;
  updateOnboardingProgress(id: number, progress: Partial<InsertOnboardingProgress>): Promise<OnboardingProgress>;
  
  // Notification operations
  getNotifications(userId: string, isRead?: boolean): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationAsRead(id: number): Promise<void>;
  markAllNotificationsAsRead(userId: string): Promise<void>;
  
  // Dashboard operations
  getUserStats(userId: string): Promise<{
    activeProjects: number;
    pendingTasks: number;
    completedTasks: number;
    teamMembers: number;
  }>;
  
  // Search operations
  searchProjects(query: string, userId?: string): Promise<Project[]>;
  searchTasks(query: string, userId?: string): Promise<Task[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations (required for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Project operations
  async getProjects(userId?: string, status?: string): Promise<Project[]> {
    let query = db.select().from(projects);
    
    if (userId && status) {
      const results = await db
        .select()
        .from(projects)
        .where(
          and(
            or(
              eq(projects.stakeholderId, userId),
              eq(projects.directorId, userId),
              eq(projects.projectManagerId, userId)
            ),
            eq(projects.status, status as any)
          )
        )
        .orderBy(desc(projects.updatedAt));
      return results;
    } else if (userId) {
      const results = await db
        .select()
        .from(projects)
        .where(
          or(
            eq(projects.stakeholderId, userId),
            eq(projects.directorId, userId),
            eq(projects.projectManagerId, userId)
          )
        )
        .orderBy(desc(projects.updatedAt));
      return results;
    } else if (status) {
      const results = await db
        .select()
        .from(projects)
        .where(eq(projects.status, status as any))
        .orderBy(desc(projects.updatedAt));
      return results;
    }
    
    return await db.select().from(projects).orderBy(desc(projects.updatedAt));
  }

  async getProject(id: number): Promise<Project | undefined> {
    const [project] = await db.select().from(projects).where(eq(projects.id, id));
    return project;
  }

  async createProject(project: InsertProject): Promise<Project> {
    const [newProject] = await db
      .insert(projects)
      .values(project)
      .returning();
    return newProject;
  }

  async updateProject(id: number, project: Partial<InsertProject>): Promise<Project> {
    const [updatedProject] = await db
      .update(projects)
      .set({ ...project, updatedAt: new Date() })
      .where(eq(projects.id, id))
      .returning();
    return updatedProject;
  }

  async deleteProject(id: number): Promise<void> {
    await db.delete(projects).where(eq(projects.id, id));
  }

  // Task operations
  async getTasks(projectId?: number, assignedTo?: string): Promise<Task[]> {
    if (projectId && assignedTo) {
      return await db
        .select()
        .from(tasks)
        .where(and(eq(tasks.projectId, projectId), eq(tasks.assignedTo, assignedTo)))
        .orderBy(desc(tasks.createdAt));
    } else if (projectId) {
      return await db
        .select()
        .from(tasks)
        .where(eq(tasks.projectId, projectId))
        .orderBy(desc(tasks.createdAt));
    } else if (assignedTo) {
      return await db
        .select()
        .from(tasks)
        .where(eq(tasks.assignedTo, assignedTo))
        .orderBy(desc(tasks.createdAt));
    }
    
    return await db.select().from(tasks).orderBy(desc(tasks.createdAt));
  }

  async getTask(id: number): Promise<Task | undefined> {
    const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
    return task;
  }

  async createTask(task: InsertTask): Promise<Task> {
    const [newTask] = await db
      .insert(tasks)
      .values(task)
      .returning();
    return newTask;
  }

  async updateTask(id: number, task: Partial<InsertTask>): Promise<Task> {
    const [updatedTask] = await db
      .update(tasks)
      .set({ ...task, updatedAt: new Date() })
      .where(eq(tasks.id, id))
      .returning();
    return updatedTask;
  }

  async deleteTask(id: number): Promise<void> {
    await db.delete(tasks).where(eq(tasks.id, id));
  }

  // Comment operations
  async getComments(projectId?: number, taskId?: number): Promise<Comment[]> {
    if (projectId && taskId) {
      return await db
        .select()
        .from(comments)
        .where(and(eq(comments.projectId, projectId), eq(comments.taskId, taskId)))
        .orderBy(desc(comments.createdAt));
    } else if (projectId) {
      return await db
        .select()
        .from(comments)
        .where(eq(comments.projectId, projectId))
        .orderBy(desc(comments.createdAt));
    } else if (taskId) {
      return await db
        .select()
        .from(comments)
        .where(eq(comments.taskId, taskId))
        .orderBy(desc(comments.createdAt));
    }
    
    return await db.select().from(comments).orderBy(desc(comments.createdAt));
  }

  async createComment(comment: InsertComment): Promise<Comment> {
    const [newComment] = await db
      .insert(comments)
      .values(comment)
      .returning();
    return newComment;
  }

  async updateComment(id: number, comment: Partial<InsertComment>): Promise<Comment> {
    const [updatedComment] = await db
      .update(comments)
      .set({ ...comment, updatedAt: new Date() })
      .where(eq(comments.id, id))
      .returning();
    return updatedComment;
  }

  async deleteComment(id: number): Promise<void> {
    await db.delete(comments).where(eq(comments.id, id));
  }

  // Onboarding operations
  async getOnboardingProgress(userId: string, projectId?: number): Promise<OnboardingProgress[]> {
    if (projectId) {
      return await db
        .select()
        .from(onboardingProgress)
        .where(and(eq(onboardingProgress.userId, userId), eq(onboardingProgress.projectId, projectId)))
        .orderBy(desc(onboardingProgress.createdAt));
    }
    
    return await db
      .select()
      .from(onboardingProgress)
      .where(eq(onboardingProgress.userId, userId))
      .orderBy(desc(onboardingProgress.createdAt));
  }

  async createOnboardingProgress(progress: InsertOnboardingProgress): Promise<OnboardingProgress> {
    const [newProgress] = await db
      .insert(onboardingProgress)
      .values(progress)
      .returning();
    return newProgress;
  }

  async updateOnboardingProgress(id: number, progress: Partial<InsertOnboardingProgress>): Promise<OnboardingProgress> {
    const [updatedProgress] = await db
      .update(onboardingProgress)
      .set({ ...progress, updatedAt: new Date() })
      .where(eq(onboardingProgress.id, id))
      .returning();
    return updatedProgress;
  }

  // Notification operations
  async getNotifications(userId: string, isRead?: boolean): Promise<Notification[]> {
    if (isRead !== undefined) {
      return await db
        .select()
        .from(notifications)
        .where(and(eq(notifications.userId, userId), eq(notifications.isRead, isRead)))
        .orderBy(desc(notifications.createdAt));
    }
    
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt));
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [newNotification] = await db
      .insert(notifications)
      .values(notification)
      .returning();
    return newNotification;
  }

  async markNotificationAsRead(id: number): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, id));
  }

  async markAllNotificationsAsRead(userId: string): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, userId));
  }

  // Dashboard operations
  async getUserStats(userId: string): Promise<{
    activeProjects: number;
    pendingTasks: number;
    completedTasks: number;
    teamMembers: number;
  }> {
    const activeProjects = await db
      .select()
      .from(projects)
      .where(
        and(
          or(
            eq(projects.stakeholderId, userId),
            eq(projects.directorId, userId),
            eq(projects.projectManagerId, userId)
          ),
          or(
            eq(projects.status, "in_progress"),
            eq(projects.status, "approved"),
            eq(projects.status, "review")
          )
        )
      );

    const pendingTasks = await db
      .select()
      .from(tasks)
      .where(
        and(
          eq(tasks.assignedTo, userId),
          or(
            eq(tasks.status, "pending"),
            eq(tasks.status, "in_progress")
          )
        )
      );

    const completedTasks = await db
      .select()
      .from(tasks)
      .where(
        and(
          eq(tasks.assignedTo, userId),
          eq(tasks.status, "completed")
        )
      );

    // For team members, count unique users across all projects the user is involved in
    const userProjects = await db
      .select()
      .from(projects)
      .where(
        or(
          eq(projects.stakeholderId, userId),
          eq(projects.directorId, userId),
          eq(projects.projectManagerId, userId)
        )
      );

    const teamMembers = new Set();
    userProjects.forEach(project => {
      if (project.stakeholderId) teamMembers.add(project.stakeholderId);
      if (project.directorId) teamMembers.add(project.directorId);
      if (project.projectManagerId) teamMembers.add(project.projectManagerId);
    });

    return {
      activeProjects: activeProjects.length,
      pendingTasks: pendingTasks.length,
      completedTasks: completedTasks.length,
      teamMembers: teamMembers.size,
    };
  }

  // Search operations
  async searchProjects(query: string, userId?: string): Promise<Project[]> {
    const searchTerm = `%${query}%`;
    
    if (userId) {
      return await db
        .select()
        .from(projects)
        .where(
          and(
            or(
              eq(projects.stakeholderId, userId),
              eq(projects.directorId, userId),
              eq(projects.projectManagerId, userId)
            ),
            or(
              ilike(projects.title, searchTerm),
              ilike(projects.description, searchTerm)
            )
          )
        )
        .orderBy(desc(projects.updatedAt));
    }
    
    return await db
      .select()
      .from(projects)
      .where(
        or(
          ilike(projects.title, searchTerm),
          ilike(projects.description, searchTerm)
        )
      )
      .orderBy(desc(projects.updatedAt));
  }

  async searchTasks(query: string, userId?: string): Promise<Task[]> {
    const searchTerm = `%${query}%`;
    
    if (userId) {
      return await db
        .select()
        .from(tasks)
        .where(
          and(
            eq(tasks.assignedTo, userId),
            or(
              ilike(tasks.title, searchTerm),
              ilike(tasks.description, searchTerm)
            )
          )
        )
        .orderBy(desc(tasks.updatedAt));
    }
    
    return await db
      .select()
      .from(tasks)
      .where(
        or(
          ilike(tasks.title, searchTerm),
          ilike(tasks.description, searchTerm)
        )
      )
      .orderBy(desc(tasks.updatedAt));
  }
}

export const storage = new DatabaseStorage();