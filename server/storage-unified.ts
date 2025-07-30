import {
  users,
  ideaObjectives,
  projects,
  checkpoints,
  projectTags,
  tasks,
  taskTemplates,
  producerAssignments,
  comments,
  onboardingProgress,
  notifications,
  userProfiles,
  producerSkillAssessments,
  anonymousSubmissions,
  feedbackReports,
  producerLevels,
  type User,
  type UpsertUser,
  type IdeaObjective,
  type InsertIdeaObjective,
  type Project,
  type InsertProject,
  type Checkpoint,
  type InsertCheckpoint,
  type ProjectTag,
  type InsertProjectTag,
  type Task,
  type InsertTask,
  type TaskTemplate,
  type InsertTaskTemplate,
  type ProducerAssignment,
  type InsertProducerAssignment,
  type Comment,
  type InsertComment,
  type OnboardingProgress,
  type InsertOnboardingProgress,
  type Notification,
  type InsertNotification,
  type UserProfile,
  type InsertUserProfile,
  type ProducerSkillAssessment,
  type InsertProducerSkillAssessment,
  type AnonymousSubmission,
  type InsertAnonymousSubmission,
  type FeedbackReport,
  type InsertFeedbackReport,
  type ProducerLevel,
  type InsertProducerLevel,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, desc, ilike, gte, lte, isNull, ne, inArray, asc, sql } from "drizzle-orm";

// Unified storage interface that consolidates all functionality
export interface IUnifiedStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getUsersByRole(role: string): Promise<User[]>;
  getAvailableProducers(producerType?: string, minRating?: number): Promise<User[]>;

  // Anonymous submission operations
  createAnonymousSubmission(email: string, ideaObjectiveId: number): Promise<void>;
  linkAnonymousSubmissionToUser(email: string, userId: string): Promise<void>;
  getAnonymousSubmissionsByEmail(email: string): Promise<any[]>;

  // Idea/Objective operations with optimized batch loading
  getIdeaObjectivesWithDetails(filters?: {
    submittedById?: string;
    status?: string;
    type?: string;
  }): Promise<Array<IdeaObjective & {
    projects: Array<Project & {
      checkpoints: Array<Checkpoint & {
        tasks: Task[];
      }>;
    }>;
  }>>;

  // Project operations with batch loading to fix N+1 queries
  getProjectsWithDetails(filters?: {
    stakeholderId?: string;
    status?: string;
  }): Promise<Array<Project & {
    checkpoints: Array<Checkpoint & {
      tasks: Array<Task & {
        assignee?: User;
      }>;
    }>;
    tags: ProjectTag[];
  }>>;

  // Task operations with batch loading
  getTasksWithDetails(filters?: {
    projectId?: number;
    checkpointId?: number;
    assignedTo?: string;
    status?: string;
  }): Promise<Array<Task & {
    checkpoint: Checkpoint;
    project: Project;
    assignee?: User;
  }>>;

  // Producer skill assessments
  getProducerSkillAssessments(userId: string): Promise<ProducerSkillAssessment[]>;
  createProducerSkillAssessment(assessment: InsertProducerSkillAssessment): Promise<ProducerSkillAssessment>;

  // Performance and caching
  invalidateCache(key: string): Promise<void>;
  getCachedData<T>(key: string): Promise<T | null>;
  setCachedData<T>(key: string, data: T, ttl?: number): Promise<void>;

  // Dashboard operations (optimized)
  getDashboardData(userId: string, role: string): Promise<{
    stats: {
      activeProjects: number;
      pendingTasks: number;
      completedTasks: number;
      teamMembers: number;
    };
    recentActivity: any[];
    notifications: Notification[];
  }>;
}

// Implementation with performance optimizations
export class UnifiedStorageImpl implements IUnifiedStorage {
  // Simple in-memory cache for demo (would use Redis in production)
  private cache = new Map<string, { data: any; expires: number }>();

  async getCachedData<T>(key: string): Promise<T | null> {
    const cached = this.cache.get(key);
    if (cached && cached.expires > Date.now()) {
      return cached.data;
    }
    this.cache.delete(key);
    return null;
  }

  async setCachedData<T>(key: string, data: T, ttl: number = 5 * 60 * 1000): Promise<void> {
    this.cache.set(key, {
      data,
      expires: Date.now() + ttl
    });
  }

  async invalidateCache(key: string): Promise<void> {
    this.cache.delete(key);
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const cacheKey = `user:${id}`;
    const cached = await this.getCachedData<User>(cacheKey);
    if (cached) return cached;

    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    const user = result[0];
    
    if (user) {
      await this.setCachedData(cacheKey, user);
    }
    
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async upsertUser(user: UpsertUser): Promise<User> {
    const existingUser = await this.getUserByEmail(user.email);
    
    if (existingUser) {
      const updated = await db
        .update(users)
        .set({ ...user, updatedAt: new Date() })
        .where(eq(users.id, existingUser.id))
        .returning();
      
      await this.invalidateCache(`user:${existingUser.id}`);
      return updated[0];
    } else {
      const created = await db.insert(users).values(user).returning();
      return created[0];
    }
  }

  async getUsersByRole(role: string): Promise<User[]> {
    const cacheKey = `users:role:${role}`;
    const cached = await this.getCachedData<User[]>(cacheKey);
    if (cached) return cached;

    const result = await db.select().from(users).where(eq(users.role, role));
    await this.setCachedData(cacheKey, result);
    return result;
  }

  async getAvailableProducers(producerType?: string, minRating?: number): Promise<User[]> {
    let query = db.select().from(users).where(eq(users.role, 'producer'));
    
    if (producerType) {
      query = query.where(eq(users.producerType, producerType));
    }
    
    return await query;
  }

  // Anonymous submissions
  async createAnonymousSubmission(email: string, ideaObjectiveId: number): Promise<void> {
    await db.insert(anonymousSubmissions).values({
      email,
      ideaObjectiveId,
    });
  }

  async linkAnonymousSubmissionToUser(email: string, userId: string): Promise<void> {
    await db
      .update(anonymousSubmissions)
      .set({ linkedUserId: userId })
      .where(eq(anonymousSubmissions.email, email));
  }

  async getAnonymousSubmissionsByEmail(email: string): Promise<any[]> {
    return await db
      .select()
      .from(anonymousSubmissions)
      .where(eq(anonymousSubmissions.email, email));
  }

  // Optimized batch loading for idea objectives with all related data
  async getIdeaObjectivesWithDetails(filters?: {
    submittedById?: string;
    status?: string;
    type?: string;
  }): Promise<Array<IdeaObjective & {
    projects: Array<Project & {
      checkpoints: Array<Checkpoint & {
        tasks: Task[];
      }>;
    }>;
  }>> {
    const cacheKey = `ideas:${JSON.stringify(filters)}`;
    const cached = await this.getCachedData(cacheKey);
    if (cached) return cached;

    // Single query to get all related data
    const result = await db
      .select({
        idea: ideaObjectives,
        project: projects,
        checkpoint: checkpoints,
        task: tasks,
      })
      .from(ideaObjectives)
      .leftJoin(projects, eq(ideaObjectives.id, projects.ideaObjectiveId))
      .leftJoin(checkpoints, eq(projects.id, checkpoints.projectId))
      .leftJoin(tasks, eq(checkpoints.id, tasks.checkpointId))
      .where(
        filters?.submittedById ? eq(ideaObjectives.submittedById, filters.submittedById) : undefined
      )
      .orderBy(desc(ideaObjectives.createdAt));

    // Transform flat results into nested structure
    const ideasMap = new Map();
    
    for (const row of result) {
      if (!row.idea) continue;
      
      if (!ideasMap.has(row.idea.id)) {
        ideasMap.set(row.idea.id, {
          ...row.idea,
          projects: new Map()
        });
      }
      
      const idea = ideasMap.get(row.idea.id);
      
      if (row.project && !idea.projects.has(row.project.id)) {
        idea.projects.set(row.project.id, {
          ...row.project,
          checkpoints: new Map()
        });
      }
      
      if (row.project && row.checkpoint && !idea.projects.get(row.project.id).checkpoints.has(row.checkpoint.id)) {
        idea.projects.get(row.project.id).checkpoints.set(row.checkpoint.id, {
          ...row.checkpoint,
          tasks: []
        });
      }
      
      if (row.task && row.checkpoint) {
        idea.projects.get(row.project.id).checkpoints.get(row.checkpoint.id).tasks.push(row.task);
      }
    }
    
    // Convert maps back to arrays
    const ideas = Array.from(ideasMap.values()).map(idea => ({
      ...idea,
      projects: Array.from(idea.projects.values()).map(project => ({
        ...project,
        checkpoints: Array.from(project.checkpoints.values())
      }))
    }));

    await this.setCachedData(cacheKey, ideas);
    return ideas;
  }

  // Optimized project loading with all related data in single query
  async getProjectsWithDetails(filters?: {
    stakeholderId?: string;
    status?: string;
  }): Promise<Array<Project & {
    checkpoints: Array<Checkpoint & {
      tasks: Array<Task & {
        assignee?: User;
      }>;
    }>;
    tags: ProjectTag[];
  }>> {
    const cacheKey = `projects:${JSON.stringify(filters)}`;
    const cached = await this.getCachedData(cacheKey);
    if (cached) return cached;

    // Single optimized query
    const result = await db
      .select({
        project: projects,
        checkpoint: checkpoints,
        task: tasks,
        assignee: users,
        tag: projectTags,
      })
      .from(projects)
      .leftJoin(checkpoints, eq(projects.id, checkpoints.projectId))
      .leftJoin(tasks, eq(checkpoints.id, tasks.checkpointId))
      .leftJoin(users, eq(tasks.assignedTo, users.id))
      .leftJoin(projectTags, eq(projects.id, projectTags.projectId))
      .orderBy(desc(projects.createdAt));

    // Transform to nested structure efficiently
    const projectsMap = new Map();
    
    for (const row of result) {
      if (!row.project) continue;
      
      if (!projectsMap.has(row.project.id)) {
        projectsMap.set(row.project.id, {
          ...row.project,
          checkpoints: new Map(),
          tags: []
        });
      }
      
      const project = projectsMap.get(row.project.id);
      
      if (row.checkpoint && !project.checkpoints.has(row.checkpoint.id)) {
        project.checkpoints.set(row.checkpoint.id, {
          ...row.checkpoint,
          tasks: []
        });
      }
      
      if (row.task && row.checkpoint) {
        const task = {
          ...row.task,
          assignee: row.assignee || undefined
        };
        project.checkpoints.get(row.checkpoint.id).tasks.push(task);
      }
      
      if (row.tag && !project.tags.find(t => t.id === row.tag.id)) {
        project.tags.push(row.tag);
      }
    }
    
    const projects = Array.from(projectsMap.values()).map(project => ({
      ...project,
      checkpoints: Array.from(project.checkpoints.values())
    }));

    await this.setCachedData(cacheKey, projects);
    return projects;
  }

  // Optimized task loading
  async getTasksWithDetails(filters?: {
    projectId?: number;
    checkpointId?: number;
    assignedTo?: string;
    status?: string;
  }): Promise<Array<Task & {
    checkpoint: Checkpoint;
    project: Project;
    assignee?: User;
  }>> {
    const cacheKey = `tasks:${JSON.stringify(filters)}`;
    const cached = await this.getCachedData(cacheKey);
    if (cached) return cached;

    const result = await db
      .select({
        task: tasks,
        checkpoint: checkpoints,
        project: projects,
        assignee: users,
      })
      .from(tasks)
      .innerJoin(checkpoints, eq(tasks.checkpointId, checkpoints.id))
      .innerJoin(projects, eq(checkpoints.projectId, projects.id))
      .leftJoin(users, eq(tasks.assignedTo, users.id))
      .where(
        and(
          filters?.projectId ? eq(projects.id, filters.projectId) : undefined,
          filters?.checkpointId ? eq(tasks.checkpointId, filters.checkpointId) : undefined,
          filters?.assignedTo ? eq(tasks.assignedTo, filters.assignedTo) : undefined,
          filters?.status ? eq(tasks.status, filters.status) : undefined
        )
      )
      .orderBy(desc(tasks.createdAt));

    const tasksWithDetails = result.map(row => ({
      ...row.task,
      checkpoint: row.checkpoint,
      project: row.project,
      assignee: row.assignee || undefined
    }));

    await this.setCachedData(cacheKey, tasksWithDetails);
    return tasksWithDetails;
  }

  // Producer skill assessments
  async getProducerSkillAssessments(userId: string): Promise<ProducerSkillAssessment[]> {
    return await db
      .select()
      .from(producerSkillAssessments)
      .where(eq(producerSkillAssessments.userId, userId))
      .orderBy(desc(producerSkillAssessments.createdAt));
  }

  async createProducerSkillAssessment(assessment: InsertProducerSkillAssessment): Promise<ProducerSkillAssessment> {
    const result = await db.insert(producerSkillAssessments).values(assessment).returning();
    return result[0];
  }

  // Optimized dashboard data
  async getDashboardData(userId: string, role: string): Promise<{
    stats: {
      activeProjects: number;
      pendingTasks: number;
      completedTasks: number;
      teamMembers: number;
    };
    recentActivity: any[];
    notifications: Notification[];
  }> {
    const cacheKey = `dashboard:${userId}:${role}`;
    const cached = await this.getCachedData(cacheKey);
    if (cached) return cached;

    // Parallel queries for dashboard data
    const [projectStats, taskStats, teamStats, notifications] = await Promise.all([
      // Active projects count
      db.select({ count: sql<number>`count(*)` })
        .from(projects)
        .where(role === 'stakeholder' ? eq(projects.stakeholderId, userId) : undefined),
      
      // Task stats
      db.select({ 
        status: tasks.status,
        count: sql<number>`count(*)` 
      })
        .from(tasks)
        .where(role === 'producer' ? eq(tasks.assignedTo, userId) : undefined)
        .groupBy(tasks.status),
      
      // Team member count
      db.select({ count: sql<number>`count(*)` }).from(users),
      
      // Recent notifications
      db.select()
        .from(notifications)
        .where(eq(notifications.userId, userId))
        .orderBy(desc(notifications.createdAt))
        .limit(10)
    ]);

    const dashboardData = {
      stats: {
        activeProjects: projectStats[0]?.count || 0,
        pendingTasks: taskStats.find(s => s.status === 'pending')?.count || 0,
        completedTasks: taskStats.find(s => s.status === 'completed')?.count || 0,
        teamMembers: teamStats[0]?.count || 0
      },
      recentActivity: [], // Could be populated from comments/updates
      notifications: notifications || []
    };

    await this.setCachedData(cacheKey, dashboardData, 2 * 60 * 1000); // Cache for 2 minutes
    return dashboardData;
  }
}

export const storage = new UnifiedStorageImpl();