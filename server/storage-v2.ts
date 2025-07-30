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
  userPreferences,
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
  feedbackReports,
  producerLevels,
  type FeedbackReport,
  type InsertFeedbackReport,
  type ProducerLevel,
  type InsertProducerLevel,
  userProfiles,
  type UserProfile,
  type InsertUserProfile,
  producerSkillAssessments,
  type ProducerSkillAssessment,
  type InsertProducerSkillAssessment,
  anonymousSubmissions,
  type AnonymousSubmission,
  type InsertAnonymousSubmission,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, desc, ilike, gte, lte, isNull, ne, inArray, asc, sql } from "drizzle-orm";

// Enhanced storage interface for CRTV workflow
export interface IStorageV2 {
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
  
  // Idea/Objective operations
  getIdeaObjectives(filters?: {
    submittedById?: string;
    status?: string;
    type?: string;
  }): Promise<IdeaObjective[]>;
  getIdeaObjective(id: number): Promise<IdeaObjective | undefined>;
  createIdeaObjective(ideaObjective: InsertIdeaObjective): Promise<IdeaObjective>;
  updateIdeaObjective(id: number, ideaObjective: Partial<InsertIdeaObjective>): Promise<IdeaObjective>;
  
  // Project operations (now represents phases)
  getProjects(ideaObjectiveId?: number): Promise<Project[]>;
  getProject(id: number): Promise<Project | undefined>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: number, project: Partial<InsertProject>): Promise<Project>;
  getProjectsByUser(userId: string, role?: string): Promise<Project[]>;
  
  // Checkpoint operations
  getCheckpoints(projectId: number): Promise<Checkpoint[]>;
  getCheckpoint(id: number): Promise<Checkpoint | undefined>;
  createCheckpoint(checkpoint: InsertCheckpoint): Promise<Checkpoint>;
  updateCheckpoint(id: number, checkpoint: Partial<InsertCheckpoint>): Promise<Checkpoint>;
  
  // Project Tag operations
  getProjectTags(projectId: number): Promise<ProjectTag[]>;
  createProjectTag(tag: InsertProjectTag): Promise<ProjectTag>;
  removeProjectTag(id: number): Promise<void>;
  getUserProjectTags(userId: string): Promise<ProjectTag[]>;
  
  // Task operations
  getTasks(filters?: {
    checkpointId?: number;
    projectId?: number;
    assignedTo?: string;
    status?: string;
  }): Promise<Task[]>;
  getTask(id: number): Promise<Task | undefined>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: number, task: Partial<InsertTask>): Promise<Task>;
  deleteTask(id: number): Promise<void>;
  
  // Task Template operations
  getTaskTemplates(stage?: string, isActive?: boolean): Promise<TaskTemplate[]>;
  createTaskTemplate(template: InsertTaskTemplate): Promise<TaskTemplate>;
  updateTaskTemplate(id: number, template: Partial<InsertTaskTemplate>): Promise<TaskTemplate>;
  
  // Producer Assignment operations
  getProducerAssignments(producerId: string): Promise<ProducerAssignment[]>;
  createProducerAssignment(assignment: InsertProducerAssignment): Promise<ProducerAssignment>;
  updateProducerAssignment(id: number, assignment: Partial<InsertProducerAssignment>): Promise<ProducerAssignment>;
  getProducerWorkload(producerId: string): Promise<number>;
  
  // Comment operations
  getComments(filters?: {
    projectId?: number;
    taskId?: number;
  }): Promise<Comment[]>;
  createComment(comment: InsertComment): Promise<Comment>;
  
  // Notification operations
  getNotifications(userId: string, isRead?: boolean): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationAsRead(id: number): Promise<void>;
  
  // Workflow operations
  getIdeaObjectiveWithFullWorkflow(id: number): Promise<{
    ideaObjective: IdeaObjective;
    projects: Project[];
    checkpoints: Checkpoint[];
    tasks: Task[];
    tags: ProjectTag[];
  } | undefined>;
  
  // Status rollup operations
  calculateCheckpointProgress(checkpointId: number): Promise<number>;
  calculateProjectProgress(projectId: number): Promise<number>;
  calculateIdeaObjectiveProgress(ideaObjectiveId: number): Promise<number>;
  
  // Legacy/compatibility methods
  searchProjects(query: string, userId?: string): Promise<Project[]>;
  searchTasks(query: string, userId?: string): Promise<Task[]>;
  getUserStats(userId: string): Promise<{
    activeProjects: number;
    pendingTasks: number;
    completedTasks: number;
    teamMembers: number;
  }>;
  getProjectWithWorkflow(id: number): Promise<any>;
  deleteProject(id: number): Promise<void>;
  
  // IdeaObjective methods
  getIdeaObjectivesBySubmitter(submittedById: string): Promise<IdeaObjective[]>;
  getAllIdeaObjectives(): Promise<IdeaObjective[]>;
  
  // Project query methods
  getProjectsByIdeaObjective(ideaObjectiveId: number): Promise<Project[]>;
  getCheckpointsByProject(projectId: number): Promise<Checkpoint[]>;
  getTasksByProject(projectId: number): Promise<Task[]>;
  
  // Producer management
  getAvailableProducers(producerType: string, days: number): Promise<User[]>;
  getProducerWorkload(producerId: string): Promise<number>;
  createProducerAssignment(data: any): Promise<any>;
  updateProducerAssignment(producerId: string, updates: any): Promise<void>;
  
  // Progress calculation
  calculateCheckpointProgress(checkpointId: number): Promise<number>;
  calculateProjectProgress(projectId: number): Promise<number>;
  calculateIdeaObjectiveProgress(ideaObjectiveId: number): Promise<number>;
  
  // Project tags
  getProjectTags(projectId: number): Promise<any[]>;
  
  // HR Performance System methods
  createFeedbackReport(data: InsertFeedbackReport): Promise<FeedbackReport>;
  getFeedbackReportsByCheckpoint(checkpointId: number): Promise<FeedbackReport[]>;
  getFeedbackReportsByReviewee(revieweeId: string): Promise<FeedbackReport[]>;
  getUserPerformance(userId: string): Promise<{
    tier: string;
    averageQuality: number;
    averageTimeliness: number;
    averageCollab: number;
    totalFeedbacks: number;
  }>;
  updateProducerLevel(userId: string, updates: Partial<ProducerLevel>): Promise<void>;
  calculateAndUpdateProducerLevel(userId: string): Promise<void>;
  getProducersNeedingFeedback(checkpointId: number): Promise<string[]>;
  checkCheckpointFeedbackComplete(checkpointId: number): Promise<boolean>;
  
  // User Profile methods
  getUserProfile(userId: string): Promise<UserProfile | undefined>;
  createUserProfile(profile: InsertUserProfile): Promise<UserProfile>;
  updateUserProfile(userId: string, profile: Partial<InsertUserProfile>): Promise<UserProfile>;
  ensureUserProfile(userId: string): Promise<UserProfile>;
}

export class DatabaseStorageV2 implements IStorageV2 {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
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

  async getUsersByRole(role: string): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(eq(users.role, role as any))
      .orderBy(desc(users.createdAt));
  }

  async getAvailableProducers(producerType?: string, minRating: number = 5): Promise<User[]> {
    const conditions = [
      eq(users.role, "producer"),
      eq(users.availability, true),
      gte(users.performanceRating, minRating)
    ];

    if (producerType) {
      conditions.push(eq(users.producerType, producerType as any));
    }

    return await db
      .select()
      .from(users)
      .where(and(...conditions))
      .orderBy(desc(users.performanceRating));
  }

  // Idea/Objective operations
  async getIdeaObjectives(filters?: {
    submittedById?: string;
    status?: string;
    type?: string;
  }): Promise<IdeaObjective[]> {
    let query = db.select().from(ideaObjectives);

    if (filters) {
      const conditions = [];
      if (filters.submittedById) {
        conditions.push(eq(ideaObjectives.submittedById, filters.submittedById));
      }
      if (filters.status) {
        conditions.push(eq(ideaObjectives.status, filters.status as any));
      }
      if (filters.type) {
        conditions.push(eq(ideaObjectives.type, filters.type as any));
      }
      if (conditions.length > 0) {
        query = query.where(and(...conditions));
      }
    }

    return await query.orderBy(desc(ideaObjectives.createdAt));
  }

  async getIdeaObjective(id: number): Promise<IdeaObjective | undefined> {
    const [ideaObjective] = await db
      .select()
      .from(ideaObjectives)
      .where(eq(ideaObjectives.id, id));
    return ideaObjective;
  }

  async createIdeaObjective(ideaObjective: InsertIdeaObjective): Promise<IdeaObjective> {
    const [newIdeaObjective] = await db
      .insert(ideaObjectives)
      .values(ideaObjective)
      .returning();
    return newIdeaObjective;
  }

  async updateIdeaObjective(id: number, ideaObjective: Partial<InsertIdeaObjective>): Promise<IdeaObjective> {
    const [updated] = await db
      .update(ideaObjectives)
      .set({ ...ideaObjective, updatedAt: new Date() })
      .where(eq(ideaObjectives.id, id))
      .returning();
    return updated;
  }

  // Project operations
  async getProjects(ideaObjectiveId?: number): Promise<Project[]> {
    if (ideaObjectiveId) {
      return await db
        .select()
        .from(projects)
        .where(eq(projects.ideaObjectiveId, ideaObjectiveId))
        .orderBy(projects.phaseNumber);
    }
    return await db
      .select()
      .from(projects)
      .orderBy(desc(projects.createdAt));
  }

  async getProject(id: number): Promise<Project | undefined> {
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, id));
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
    const [updated] = await db
      .update(projects)
      .set({ ...project, updatedAt: new Date() })
      .where(eq(projects.id, id))
      .returning();
    return updated;
  }

  async getProjectsByUser(userId: string, role?: string): Promise<Project[]> {
    if (role === "director") {
      return await db
        .select()
        .from(projects)
        .where(eq(projects.directorId, userId))
        .orderBy(desc(projects.createdAt));
    } else if (role === "project_manager") {
      return await db
        .select()
        .from(projects)
        .where(eq(projects.projectManagerId, userId))
        .orderBy(desc(projects.createdAt));
    } else {
      // Get projects through project tags
      const tags = await db
        .select()
        .from(projectTags)
        .where(eq(projectTags.userId, userId));
      
      const projectIds = Array.from(new Set(tags.map(tag => tag.projectId)));
      
      if (projectIds.length === 0) return [];
      
      return await db
        .select()
        .from(projects)
        .where(or(...projectIds.map(id => eq(projects.id, id))))
        .orderBy(desc(projects.createdAt));
    }
  }

  // Checkpoint operations
  async getCheckpoints(projectId: number): Promise<Checkpoint[]> {
    return await db
      .select()
      .from(checkpoints)
      .where(eq(checkpoints.projectId, projectId))
      .orderBy(checkpoints.order);
  }

  async getCheckpoint(id: number): Promise<Checkpoint | undefined> {
    const [checkpoint] = await db
      .select()
      .from(checkpoints)
      .where(eq(checkpoints.id, id));
    return checkpoint;
  }

  async createCheckpoint(checkpoint: InsertCheckpoint): Promise<Checkpoint> {
    const [newCheckpoint] = await db
      .insert(checkpoints)
      .values(checkpoint)
      .returning();
    return newCheckpoint;
  }

  async updateCheckpoint(id: number, checkpoint: Partial<InsertCheckpoint>): Promise<Checkpoint> {
    const [updated] = await db
      .update(checkpoints)
      .set({ ...checkpoint, updatedAt: new Date() })
      .where(eq(checkpoints.id, id))
      .returning();
    return updated;
  }

  // Project Tag operations
  async getProjectTags(projectId: number): Promise<ProjectTag[]> {
    return await db
      .select()
      .from(projectTags)
      .where(eq(projectTags.projectId, projectId));
  }

  async createProjectTag(tag: InsertProjectTag): Promise<ProjectTag> {
    const [newTag] = await db
      .insert(projectTags)
      .values(tag)
      .returning();
    return newTag;
  }

  async removeProjectTag(id: number): Promise<void> {
    await db.delete(projectTags).where(eq(projectTags.id, id));
  }

  async getUserProjectTags(userId: string): Promise<ProjectTag[]> {
    return await db
      .select()
      .from(projectTags)
      .where(eq(projectTags.userId, userId));
  }

  // Task operations
  async getTasks(filters?: {
    checkpointId?: number;
    projectId?: number;
    assignedTo?: string;
    status?: string;
  }): Promise<Task[]> {
    let query = db.select().from(tasks);

    if (filters) {
      const conditions = [];
      if (filters.checkpointId) {
        conditions.push(eq(tasks.checkpointId, filters.checkpointId));
      }
      if (filters.projectId) {
        conditions.push(eq(tasks.projectId, filters.projectId));
      }
      if (filters.assignedTo) {
        conditions.push(eq(tasks.assignedTo, filters.assignedTo));
      }
      if (filters.status) {
        conditions.push(eq(tasks.status, filters.status as any));
      }
      if (conditions.length > 0) {
        query = query.where(and(...conditions));
      }
    }

    return await query.orderBy(desc(tasks.createdAt));
  }

  async getTask(id: number): Promise<Task | undefined> {
    const [task] = await db
      .select()
      .from(tasks)
      .where(eq(tasks.id, id));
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
    const [updated] = await db
      .update(tasks)
      .set({ ...task, updatedAt: new Date() })
      .where(eq(tasks.id, id))
      .returning();
    return updated;
  }

  async deleteTask(id: number): Promise<void> {
    await db.delete(tasks).where(eq(tasks.id, id));
  }

  // Task Template operations
  async getTaskTemplates(stage?: string, isActive: boolean = true): Promise<TaskTemplate[]> {
    let query = db.select().from(taskTemplates);

    if (stage && isActive) {
      query = query.where(
        and(
          eq(taskTemplates.stage, stage as any),
          eq(taskTemplates.isActive, isActive)
        )
      );
    } else if (stage) {
      query = query.where(eq(taskTemplates.stage, stage as any));
    } else if (isActive !== undefined) {
      query = query.where(eq(taskTemplates.isActive, isActive));
    }

    return await query.orderBy(taskTemplates.order);
  }

  async createTaskTemplate(template: InsertTaskTemplate): Promise<TaskTemplate> {
    const [newTemplate] = await db
      .insert(taskTemplates)
      .values(template)
      .returning();
    return newTemplate;
  }

  async updateTaskTemplate(id: number, template: Partial<InsertTaskTemplate>): Promise<TaskTemplate> {
    const [updated] = await db
      .update(taskTemplates)
      .set({ ...template, updatedAt: new Date() })
      .where(eq(taskTemplates.id, id))
      .returning();
    return updated;
  }

  // Producer Assignment operations
  async getProducerAssignments(producerId: string): Promise<ProducerAssignment[]> {
    return await db
      .select()
      .from(producerAssignments)
      .where(
        and(
          eq(producerAssignments.producerId, producerId),
          isNull(producerAssignments.completedAt)
        )
      );
  }

  async createProducerAssignment(assignment: InsertProducerAssignment): Promise<ProducerAssignment> {
    const [newAssignment] = await db
      .insert(producerAssignments)
      .values(assignment)
      .returning();
    return newAssignment;
  }

  async updateProducerAssignment(id: number, assignment: Partial<InsertProducerAssignment>): Promise<ProducerAssignment> {
    const [updated] = await db
      .update(producerAssignments)
      .set(assignment)
      .where(eq(producerAssignments.id, id))
      .returning();
    return updated;
  }

  async getProducerWorkload(producerId: string): Promise<number> {
    const assignments = await this.getProducerAssignments(producerId);
    return assignments.length;
  }

  // Comment operations
  async getComments(filters?: {
    projectId?: number;
    taskId?: number;
  }): Promise<Comment[]> {
    let query = db.select().from(comments);

    if (filters) {
      const conditions = [];
      if (filters.projectId) {
        conditions.push(eq(comments.projectId, filters.projectId));
      }
      if (filters.taskId) {
        conditions.push(eq(comments.taskId, filters.taskId));
      }
      if (conditions.length > 0) {
        query = query.where(and(...conditions));
      }
    }

    return await query.orderBy(desc(comments.createdAt));
  }

  async createComment(comment: InsertComment): Promise<Comment> {
    const [newComment] = await db
      .insert(comments)
      .values(comment)
      .returning();
    return newComment;
  }

  // Notification operations
  async getNotifications(userId: string, isRead?: boolean): Promise<Notification[]> {
    if (isRead !== undefined) {
      return await db
        .select()
        .from(notifications)
        .where(
          and(
            eq(notifications.userId, userId),
            eq(notifications.isRead, isRead)
          )
        )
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

  // Workflow operations
  async getIdeaObjectiveWithFullWorkflow(id: number): Promise<{
    ideaObjective: IdeaObjective;
    projects: Project[];
    checkpoints: Checkpoint[];
    tasks: Task[];
    tags: ProjectTag[];
  } | undefined> {
    const ideaObjective = await this.getIdeaObjective(id);
    if (!ideaObjective) return undefined;

    const projects = await this.getProjects(id);
    const projectIds = projects.map(p => p.id);

    let checkpoints: Checkpoint[] = [];
    let tasks: Task[] = [];
    let tags: ProjectTag[] = [];

    if (projectIds.length > 0) {
      checkpoints = await db
        .select()
        .from(checkpoints)
        .where(or(...projectIds.map(id => eq(checkpoints.projectId, id))))
        .orderBy(checkpoints.projectId, checkpoints.order);

      tasks = await db
        .select()
        .from(tasks)
        .where(or(...projectIds.map(id => eq(tasks.projectId, id))))
        .orderBy(tasks.checkpointId, tasks.createdAt);

      tags = await db
        .select()
        .from(projectTags)
        .where(or(...projectIds.map(id => eq(projectTags.projectId, id))));
    }

    return {
      ideaObjective,
      projects,
      checkpoints,
      tasks,
      tags,
    };
  }

  // Status rollup operations
  async calculateCheckpointProgress(checkpointId: number): Promise<number> {
    const checkpointTasks = await this.getTasks({ checkpointId });
    if (checkpointTasks.length === 0) return 0;

    const completedTasks = checkpointTasks.filter(task => task.status === "completed");
    return Math.round((completedTasks.length / checkpointTasks.length) * 100);
  }

  async calculateProjectProgress(projectId: number): Promise<number> {
    const projectCheckpoints = await this.getCheckpoints(projectId);
    if (projectCheckpoints.length === 0) return 0;

    const checkpointProgresses = await Promise.all(
      projectCheckpoints.map(checkpoint => this.calculateCheckpointProgress(checkpoint.id))
    );

    const totalProgress = checkpointProgresses.reduce((sum, progress) => sum + progress, 0);
    return Math.round(totalProgress / projectCheckpoints.length);
  }

  async calculateIdeaObjectiveProgress(ideaObjectiveId: number): Promise<number> {
    const ideaProjects = await this.getProjects(ideaObjectiveId);
    if (ideaProjects.length === 0) return 0;

    const projectProgresses = await Promise.all(
      ideaProjects.map(project => this.calculateProjectProgress(project.id))
    );

    const totalProgress = projectProgresses.reduce((sum, progress) => sum + progress, 0);
    return Math.round(totalProgress / ideaProjects.length);
  }

  // Optimized batch loading methods to fix N+1 query problems
  async getCheckpointsByProjectIds(projectIds: number[]): Promise<Record<number, Checkpoint[]>> {
    if (projectIds.length === 0) return {};
    
    const checkpointsList = await db
      .select()
      .from(checkpoints)
      .where(inArray(checkpoints.projectId, projectIds))
      .orderBy(checkpoints.order);
    
    // Group by project ID
    const checkpointsMap: Record<number, Checkpoint[]> = {};
    for (const checkpoint of checkpointsList) {
      if (!checkpointsMap[checkpoint.projectId]) {
        checkpointsMap[checkpoint.projectId] = [];
      }
      checkpointsMap[checkpoint.projectId].push(checkpoint);
    }
    
    return checkpointsMap;
  }

  async getTasksByCheckpointIds(checkpointIds: number[]): Promise<Record<number, Task[]>> {
    if (checkpointIds.length === 0) return {};
    
    const tasksList = await db
      .select()
      .from(tasks)
      .where(inArray(tasks.checkpointId, checkpointIds))
      .orderBy(tasks.createdAt);
    
    // Group by checkpoint ID
    const tasksMap: Record<number, Task[]> = {};
    for (const task of tasksList) {
      if (!tasksMap[task.checkpointId]) {
        tasksMap[task.checkpointId] = [];
      }
      tasksMap[task.checkpointId].push(task);
    }
    
    return tasksMap;
  }

  async getProjectTagsByProjectIds(projectIds: number[]): Promise<Record<number, ProjectTag[]>> {
    if (projectIds.length === 0) return {};
    
    const tagsList = await db
      .select()
      .from(projectTags)
      .where(inArray(projectTags.projectId, projectIds));
    
    // Group by project ID
    const tagsMap: Record<number, ProjectTag[]> = {};
    for (const tag of tagsList) {
      if (!tagsMap[tag.projectId]) {
        tagsMap[tag.projectId] = [];
      }
      tagsMap[tag.projectId].push(tag);
    }
    
    return tagsMap;
  }

  // Search and pagination methods
  async searchProjects(query: string, userId?: string): Promise<Project[]> {
    const queryLower = query.toLowerCase();
    let dbQuery = db
      .select()
      .from(projects)
      .where(
        or(
          ilike(projects.phaseTitle, `%${query}%`),
          ilike(projects.description, `%${query}%`)
        )
      );

    if (userId) {
      dbQuery = dbQuery.where(eq(projects.stakeholderId, userId));
    }

    return await dbQuery.orderBy(desc(projects.createdAt)).limit(50);
  }

  async searchTasks(query: string, userId?: string): Promise<Task[]> {
    let dbQuery = db
      .select()
      .from(tasks)
      .where(
        or(
          ilike(tasks.title, `%${query}%`),
          ilike(tasks.description, `%${query}%`)
        )
      );

    if (userId) {
      dbQuery = dbQuery.where(eq(tasks.assignedTo, userId));
    }

    return await dbQuery.orderBy(desc(tasks.createdAt)).limit(50);
  }

  async searchIdeaObjectives(query: string, userId?: string): Promise<IdeaObjective[]> {
    let dbQuery = db
      .select()
      .from(ideaObjectives)
      .where(
        or(
          ilike(ideaObjectives.title, `%${query}%`),
          ilike(ideaObjectives.description, `%${query}%`)
        )
      );

    if (userId) {
      dbQuery = dbQuery.where(eq(ideaObjectives.submittedById, userId));
    }

    return await dbQuery.orderBy(desc(ideaObjectives.createdAt)).limit(50);
  }

  async getPaginatedProjects(options: {
    stakeholderId?: string;
    status?: string;
    limit: number;
    offset: number;
    sortBy: string;
    sortOrder: 'asc' | 'desc';
  }): Promise<{
    projects: Project[];
    total: number;
    hasMore: boolean;
  }> {
    let query = db.select().from(projects);
    let countQuery = db.select({ count: sql<number>`count(*)` }).from(projects);

    const conditions = [];
    if (options.stakeholderId) {
      conditions.push(eq(projects.stakeholderId, options.stakeholderId));
    }
    if (options.status) {
      conditions.push(eq(projects.status, options.status));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
      countQuery = countQuery.where(and(...conditions));
    }

    // Apply sorting
    const sortColumn = projects[options.sortBy as keyof typeof projects] || projects.createdAt;
    if (options.sortOrder === 'asc') {
      query = query.orderBy(asc(sortColumn));
    } else {
      query = query.orderBy(desc(sortColumn));
    }

    // Apply pagination
    query = query.limit(options.limit).offset(options.offset);

    const [projectResults, countResults] = await Promise.all([
      query,
      countQuery
    ]);

    const total = countResults[0]?.count || 0;
    const hasMore = options.offset + options.limit < total;

    return {
      projects: projectResults,
      total,
      hasMore
    };
  }

  async getUserStats(userId: string): Promise<{
    activeProjects: number;
    pendingTasks: number;
    completedTasks: number;
    teamMembers: number;
  }> {
    const userProjects = await this.getProjectsByUser(userId);
    const activeProjects = userProjects.filter(p => p.status === "in_progress").length;
    
    const userTasks = await this.getTasks({ assignedTo: userId });
    const pendingTasks = userTasks.filter(t => t.status === "pending" || t.status === "assigned").length;
    const completedTasks = userTasks.filter(t => t.status === "completed").length;
    
    // Simple team members count - users who share projects
    const allProjectIds = userProjects.map(p => p.id);
    const allTags = await Promise.all(allProjectIds.map(id => this.getProjectTags(id)));
    const allTaggedUsers = new Set(allTags.flat().map(tag => tag.userId));
    const teamMembers = allTaggedUsers.size;

    return {
      activeProjects,
      pendingTasks,
      completedTasks,
      teamMembers
    };
  }

  async getProjectWithWorkflow(id: number): Promise<any> {
    // Legacy compatibility - return project with related data
    const project = await this.getProject(id);
    if (!project) return undefined;

    const checkpoints = await this.getCheckpoints(id);
    const tasks = await this.getTasks({ projectId: id });
    const tags = await this.getProjectTags(id);

    return {
      project,
      checkpoints,
      tasks,
      tags
    };
  }

  async deleteProject(id: number): Promise<void> {
    // Note: In a real app, you might want to soft delete or cascade delete related records
    await db.delete(projects).where(eq(projects.id, id));
  }

  async getIdeaObjectivesBySubmitter(submittedById: string): Promise<IdeaObjective[]> {
    return await db
      .select()
      .from(ideaObjectives)
      .where(eq(ideaObjectives.submittedById, submittedById))
      .orderBy(desc(ideaObjectives.createdAt));
  }

  async getAllIdeaObjectives(): Promise<IdeaObjective[]> {
    return await db
      .select()
      .from(ideaObjectives)
      .orderBy(desc(ideaObjectives.createdAt));
  }

  async getProjectsByIdeaObjective(ideaObjectiveId: number): Promise<Project[]> {
    return await db
      .select()
      .from(projects)
      .where(eq(projects.ideaObjectiveId, ideaObjectiveId))
      .orderBy(asc(projects.phaseNumber));
  }

  async getCheckpointsByProject(projectId: number): Promise<Checkpoint[]> {
    return await db
      .select()
      .from(checkpoints)
      .where(eq(checkpoints.projectId, projectId))
      .orderBy(checkpoints.order);
  }

  async getTasksByProject(projectId: number): Promise<Task[]> {
    const projectCheckpoints = await this.getCheckpointsByProject(projectId);
    const checkpointIds = projectCheckpoints.map(cp => cp.id);
    
    if (checkpointIds.length === 0) return [];
    
    return await db
      .select()
      .from(tasks)
      .where(inArray(tasks.checkpointId, checkpointIds))
      .orderBy(tasks.priority, tasks.createdAt);
  }

  async getAvailableProducers(producerType: string, days: number): Promise<User[]> {
    // Get users with the specified producer type who are available
    return await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.role, 'producer'),
          sql`${users.producerType} = ${producerType}`
        )
      );
  }

  async getProducerWorkload(producerId: string): Promise<number> {
    // Count active tasks assigned to this producer
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(tasks)
      .where(
        and(
          eq(tasks.assignedTo, producerId),
          inArray(tasks.status, ['in_progress', 'pending'])
        )
      );
    
    return result?.count || 0;
  }

  async createProducerAssignment(data: any): Promise<any> {
    const [assignment] = await db
      .insert(producerAssignments)
      .values(data)
      .returning();
    return assignment;
  }

  async updateProducerAssignment(producerId: string, updates: any): Promise<void> {
    // This would need to increment values rather than set them
    // For now, just update the record if it exists
    await db
      .update(producerAssignments)
      .set({
        ...updates,
        updatedAt: new Date()
      })
      .where(eq(producerAssignments.producerId, producerId));
  }

  async calculateCheckpointProgress(checkpointId: number): Promise<number> {
    const tasks = await this.getTasks({ checkpointId });
    if (tasks.length === 0) return 0;
    
    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    return Math.round((completedTasks / tasks.length) * 100);
  }

  async calculateProjectProgress(projectId: number): Promise<number> {
    const checkpoints = await this.getCheckpointsByProject(projectId);
    if (checkpoints.length === 0) return 0;
    
    const completedCheckpoints = checkpoints.filter(c => c.status === 'completed').length;
    return Math.round((completedCheckpoints / checkpoints.length) * 100);
  }

  async calculateIdeaObjectiveProgress(ideaObjectiveId: number): Promise<number> {
    const projects = await this.getProjectsByIdeaObjective(ideaObjectiveId);
    if (projects.length === 0) return 0;
    
    const completedProjects = projects.filter(p => p.status === 'completed').length;
    return Math.round((completedProjects / projects.length) * 100);
  }

  async getProjectTags(projectId: number): Promise<any[]> {
    return await db
      .select({
        ...projectTags,
        user: users
      })
      .from(projectTags)
      .leftJoin(users, eq(projectTags.userId, users.id))
      .where(eq(projectTags.projectId, projectId));
  }

  // HR Performance System implementations
  
  async createFeedbackReport(data: InsertFeedbackReport): Promise<FeedbackReport> {
    const [report] = await db
      .insert(feedbackReports)
      .values(data)
      .returning();
    return report;
  }

  async getFeedbackReportsByCheckpoint(checkpointId: number): Promise<FeedbackReport[]> {
    return await db
      .select()
      .from(feedbackReports)
      .where(eq(feedbackReports.checkpointId, checkpointId))
      .orderBy(desc(feedbackReports.submittedAt));
  }

  async getFeedbackReportsByReviewee(revieweeId: string): Promise<FeedbackReport[]> {
    return await db
      .select()
      .from(feedbackReports)
      .where(eq(feedbackReports.revieweeId, revieweeId))
      .orderBy(desc(feedbackReports.submittedAt));
  }

  async getUserPerformance(userId: string): Promise<{
    tier: string;
    averageQuality: number;
    averageTimeliness: number;
    averageCollab: number;
    totalFeedbacks: number;
  }> {
    // Get producer level info
    const [producerLevel] = await db
      .select()
      .from(producerLevels)
      .where(eq(producerLevels.userId, userId));

    // If no producer level exists yet, create default and return
    if (!producerLevel) {
      await db.insert(producerLevels).values({
        userId,
        tier: "3", // Default middle tier
      });
      
      return {
        tier: "3",
        averageQuality: 0,
        averageTimeliness: 0,
        averageCollab: 0,
        totalFeedbacks: 0,
      };
    }

    return {
      tier: producerLevel.tier,
      averageQuality: producerLevel.averageQuality ? parseFloat(producerLevel.averageQuality) : 0,
      averageTimeliness: producerLevel.averageTimeliness ? parseFloat(producerLevel.averageTimeliness) : 0,
      averageCollab: producerLevel.averageCollab ? parseFloat(producerLevel.averageCollab) : 0,
      totalFeedbacks: producerLevel.totalFeedbacks || 0,
    };
  }

  async updateProducerLevel(userId: string, updates: Partial<ProducerLevel>): Promise<void> {
    await db
      .update(producerLevels)
      .set({
        ...updates,
        lastUpdated: new Date(),
      })
      .where(eq(producerLevels.userId, userId));
  }

  async calculateAndUpdateProducerLevel(userId: string): Promise<void> {
    // Get all feedback reports for this user
    const feedbacks = await this.getFeedbackReportsByReviewee(userId);
    
    if (feedbacks.length === 0) return;

    // Calculate averages
    const totalQuality = feedbacks.reduce((sum, f) => sum + f.qualityScore, 0);
    const totalTimeliness = feedbacks.reduce((sum, f) => sum + f.timelinessScore, 0);
    const totalCollab = feedbacks.reduce((sum, f) => sum + f.collabScore, 0);
    
    const avgQuality = totalQuality / feedbacks.length;
    const avgTimeliness = totalTimeliness / feedbacks.length;
    const avgCollab = totalCollab / feedbacks.length;
    
    // Calculate overall average
    const overallAverage = (avgQuality + avgTimeliness + avgCollab) / 3;
    
    // Determine tier based on overall average
    let tier: string;
    if (overallAverage >= 4.5) tier = "5";
    else if (overallAverage >= 3.5) tier = "4";
    else if (overallAverage >= 2.5) tier = "3";
    else if (overallAverage >= 1.5) tier = "2";
    else tier = "1";

    // Check if producer level exists
    const [existing] = await db
      .select()
      .from(producerLevels)
      .where(eq(producerLevels.userId, userId));

    if (existing) {
      // Update existing
      await this.updateProducerLevel(userId, {
        tier: tier as any,
        averageQuality: avgQuality.toFixed(2) as any,
        averageTimeliness: avgTimeliness.toFixed(2) as any,
        averageCollab: avgCollab.toFixed(2) as any,
        totalFeedbacks: feedbacks.length,
        lastCalculated: new Date(),
      });
    } else {
      // Create new
      await db.insert(producerLevels).values({
        userId,
        tier: tier as any,
        averageQuality: avgQuality.toFixed(2) as any,
        averageTimeliness: avgTimeliness.toFixed(2) as any,
        averageCollab: avgCollab.toFixed(2) as any,
        totalFeedbacks: feedbacks.length,
        lastCalculated: new Date(),
      });
    }
  }

  async getProducersNeedingFeedback(checkpointId: number): Promise<string[]> {
    // Get checkpoint and its tasks
    const checkpoint = await this.getCheckpoint(checkpointId);
    if (!checkpoint) return [];

    // Get all tasks for this checkpoint
    const tasks = await this.getTasks({ checkpointId });
    
    // Get unique producer IDs from tasks
    const producerIds = [...new Set(tasks
      .filter(t => t.assignedTo)
      .map(t => t.assignedTo!)
    )];

    // Get existing feedback for this checkpoint
    const existingFeedback = await this.getFeedbackReportsByCheckpoint(checkpointId);
    const reviewedProducerIds = existingFeedback.map(f => f.revieweeId);

    // Return producers who haven't been reviewed yet
    return producerIds.filter(id => !reviewedProducerIds.includes(id));
  }

  async checkCheckpointFeedbackComplete(checkpointId: number): Promise<boolean> {
    const producersNeeding = await this.getProducersNeedingFeedback(checkpointId);
    return producersNeeding.length === 0;
  }

  // User Profile methods
  async getUserProfile(userId: string): Promise<UserProfile | undefined> {
    const [profile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId));
    return profile;
  }

  async createUserProfile(profile: InsertUserProfile): Promise<UserProfile> {
    const [newProfile] = await db
      .insert(userProfiles)
      .values(profile)
      .returning();
    return newProfile;
  }

  async updateUserProfile(userId: string, profile: Partial<InsertUserProfile>): Promise<UserProfile> {
    const [updatedProfile] = await db
      .update(userProfiles)
      .set({
        ...profile,
        updatedAt: new Date(),
      })
      .where(eq(userProfiles.userId, userId))
      .returning();
    return updatedProfile;
  }

  async ensureUserProfile(userId: string): Promise<UserProfile> {
    // Check if profile exists
    const existingProfile = await this.getUserProfile(userId);
    if (existingProfile) {
      return existingProfile;
    }

    // Get user for basic info
    const user = await this.getUser(userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Create default profile
    return await this.createUserProfile({
      userId,
      skills: [],
      abilities: [],
      modePreference: "light",
      level: 1,
      isPublic: true,
    });
  }

  // Anonymous submission operations
  async createAnonymousSubmission(email: string, ideaObjectiveId: number): Promise<void> {
    await db.insert(anonymousSubmissions).values({
      email,
      ideaObjectiveId,
    });
  }

  async linkAnonymousSubmissionToUser(email: string, userId: string): Promise<void> {
    // Update anonymous submissions to link them to the new user
    await db
      .update(anonymousSubmissions)
      .set({ 
        userId, 
        accountCreated: true, 
        convertedAt: new Date() 
      })
      .where(eq(anonymousSubmissions.email, email));

    // Update the idea objectives to link them to the user
    const submissions = await db
      .select()
      .from(anonymousSubmissions)
      .where(eq(anonymousSubmissions.email, email));

    for (const submission of submissions) {
      await db
        .update(ideaObjectives)
        .set({ 
          submittedById: userId, 
          isAnonymous: false,
          submitterEmail: null 
        })
        .where(eq(ideaObjectives.id, submission.ideaObjectiveId));
    }
  }

  async getAnonymousSubmissionsByEmail(email: string): Promise<any[]> {
    const submissions = await db
      .select({
        id: anonymousSubmissions.id,
        ideaObjectiveId: anonymousSubmissions.ideaObjectiveId,
        accountCreated: anonymousSubmissions.accountCreated,
        createdAt: anonymousSubmissions.createdAt,
        ideaTitle: ideaObjectives.title,
        ideaDescription: ideaObjectives.description,
      })
      .from(anonymousSubmissions)
      .leftJoin(ideaObjectives, eq(anonymousSubmissions.ideaObjectiveId, ideaObjectives.id))
      .where(eq(anonymousSubmissions.email, email));
    
    return submissions;
  }

  // Producer Skill Assessment methods
  async createProducerSkillAssessment(assessment: InsertProducerSkillAssessment): Promise<ProducerSkillAssessment> {
    const [result] = await db.insert(producerSkillAssessments).values(assessment).returning();
    return result;
  }

  async getProducerSkillAssessments(producerId: string): Promise<ProducerSkillAssessment[]> {
    return await db
      .select()
      .from(producerSkillAssessments)
      .where(eq(producerSkillAssessments.producerId, producerId))
      .orderBy(desc(producerSkillAssessments.createdAt));
  }

  async getProducerSkillAssessmentsByCategory(producerId: string, skillCategory: string): Promise<ProducerSkillAssessment[]> {
    return await db
      .select()
      .from(producerSkillAssessments)
      .where(
        and(
          eq(producerSkillAssessments.producerId, producerId),
          eq(producerSkillAssessments.skillCategory, skillCategory)
        )
      )
      .orderBy(desc(producerSkillAssessments.createdAt));
  }

  async updateProducerSkillAssessment(id: number, updates: Partial<ProducerSkillAssessment>): Promise<ProducerSkillAssessment> {
    const [result] = await db
      .update(producerSkillAssessments)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(producerSkillAssessments.id, id))
      .returning();
    return result;
  }
  // Get all idea objectives for search purposes
  async getIdeaObjectives(): Promise<IdeaObjective[]> {
    try {
      const ideas = await db.select().from(ideaObjectivesTable);
      return ideas;
    } catch (error) {
      console.error('Error fetching idea objectives:', error);
      throw error;
    }
  }

  // Get all tasks for search purposes
  async getTasks(): Promise<Task[]> {
    try {
      const tasks = await db.select().from(tasksTable);
      return tasks;
    } catch (error) {
      console.error('Error fetching tasks:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const storageV2 = new DatabaseStorageV2();
export const storage = storageV2; // Backward compatibility