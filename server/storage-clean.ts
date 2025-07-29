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
  
  // Project operations
  getProjects(ideaObjectiveId?: number): Promise<Project[]>;
  getProject(id: number): Promise<Project | undefined>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: number, project: Partial<InsertProject>): Promise<Project>;
  getProjectsByUser(userId: string, role?: string): Promise<Project[]>;
  getProjectsByIdeaObjective(ideaObjectiveId: number): Promise<Project[]>;
  
  // Checkpoint operations
  getCheckpoints(projectId: number): Promise<Checkpoint[]>;
  getCheckpointsByProject(projectId: number): Promise<Checkpoint[]>;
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
  getTasksByProject(projectId: number): Promise<Task[]>;
  getTasksByCheckpoint(checkpointId: number): Promise<Task[]>;
  getTasksByProducer(producerId: string): Promise<Task[]>;
  
  // Task Template operations
  getTaskTemplates(stage?: string, checkpointType?: string): Promise<TaskTemplate[]>;
  createTaskTemplate(template: InsertTaskTemplate): Promise<TaskTemplate>;
  updateTaskTemplate(id: number, template: Partial<InsertTaskTemplate>): Promise<TaskTemplate>;
  
  // Producer Assignment operations
  getProducerAssignments(producerId?: string, taskId?: number): Promise<ProducerAssignment[]>;
  createProducerAssignment(assignment: InsertProducerAssignment): Promise<ProducerAssignment>;
  updateProducerAssignment(id: number, assignment: Partial<InsertProducerAssignment>): Promise<ProducerAssignment>;
  
  // Comment operations
  getComments(projectId?: number, taskId?: number): Promise<Comment[]>;
  createComment(comment: InsertComment): Promise<Comment>;
  updateComment(id: number, comment: Partial<InsertComment>): Promise<Comment>;
  
  // Notification operations
  getUserNotifications(userId: string): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationRead(id: number): Promise<void>;
  
  // Onboarding operations
  getOnboardingProgress(userId?: string, projectId?: number): Promise<OnboardingProgress[]>;
  createOnboardingProgress(progress: InsertOnboardingProgress): Promise<OnboardingProgress>;
  updateOnboardingProgress(id: number, progress: Partial<InsertOnboardingProgress>): Promise<OnboardingProgress>;
  
  // HR Performance operations
  createFeedbackReport(feedback: InsertFeedbackReport): Promise<FeedbackReport>;
  getFeedbackReports(checkpointId?: number, revieweeId?: string): Promise<FeedbackReport[]>;
  getProducerLevel(userId: string): Promise<ProducerLevel | undefined>;
  upsertProducerLevel(level: InsertProducerLevel): Promise<ProducerLevel>;
  
  // User Profile operations
  getUserProfile(userId: string): Promise<UserProfile | undefined>;
  createUserProfile(profile: InsertUserProfile): Promise<UserProfile>;
  updateUserProfile(userId: string, profile: Partial<InsertUserProfile>): Promise<UserProfile>;
  
  // Producer Skill Assessment operations
  getProducerSkillAssessments(producerId: string): Promise<ProducerSkillAssessment[]>;
  createProducerSkillAssessment(assessment: InsertProducerSkillAssessment): Promise<ProducerSkillAssessment>;
  updateProducerSkillAssessment(id: number, assessment: Partial<InsertProducerSkillAssessment>): Promise<ProducerSkillAssessment>;
}

export class StorageV2 implements IStorageV2 {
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

  // Anonymous submission operations
  async createAnonymousSubmission(email: string, ideaObjectiveId: number): Promise<void> {
    await db.insert(anonymousSubmissions).values({
      email,
      ideaObjectiveId,
    });
  }

  async linkAnonymousSubmissionToUser(email: string, userId: string): Promise<void> {
    const submissions = await db
      .select()
      .from(anonymousSubmissions)
      .where(eq(anonymousSubmissions.email, email));

    for (const submission of submissions) {
      await db
        .update(ideaObjectives)
        .set({ submittedById: userId, isAnonymous: false })
        .where(eq(ideaObjectives.id, submission.ideaObjectiveId));
    }

    await db.delete(anonymousSubmissions).where(eq(anonymousSubmissions.email, email));
  }

  async getAnonymousSubmissionsByEmail(email: string): Promise<any[]> {
    return await db
      .select()
      .from(anonymousSubmissions)
      .innerJoin(ideaObjectives, eq(anonymousSubmissions.ideaObjectiveId, ideaObjectives.id))
      .where(eq(anonymousSubmissions.email, email));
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
    let query = db.select().from(projects);
    
    if (ideaObjectiveId) {
      query = query.where(eq(projects.ideaObjectiveId, ideaObjectiveId));
    }
    
    return await query.orderBy(asc(projects.phaseNumber));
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
    let query = db
      .select({
        project: projects,
      })
      .from(projects)
      .innerJoin(projectTags, eq(projects.id, projectTags.projectId))
      .where(eq(projectTags.userId, userId));

    if (role) {
      query = query.where(and(
        eq(projectTags.userId, userId),
        eq(projectTags.roleTaggedAs, role as any)
      ));
    }

    const results = await query;
    return results.map(r => r.project);
  }

  async getProjectsByIdeaObjective(ideaObjectiveId: number): Promise<Project[]> {
    return await db
      .select()
      .from(projects)
      .where(eq(projects.ideaObjectiveId, ideaObjectiveId))
      .orderBy(asc(projects.phaseNumber));
  }

  // Checkpoint operations
  async getCheckpoints(projectId: number): Promise<Checkpoint[]> {
    return await db
      .select()
      .from(checkpoints)
      .where(eq(checkpoints.projectId, projectId))
      .orderBy(asc(checkpoints.order));
  }

  async getCheckpointsByProject(projectId: number): Promise<Checkpoint[]> {
    return await this.getCheckpoints(projectId);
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

  async getTasksByProject(projectId: number): Promise<Task[]> {
    return await db
      .select()
      .from(tasks)
      .where(eq(tasks.projectId, projectId))
      .orderBy(desc(tasks.createdAt));
  }

  async getTasksByCheckpoint(checkpointId: number): Promise<Task[]> {
    return await db
      .select()
      .from(tasks)
      .where(eq(tasks.checkpointId, checkpointId))
      .orderBy(desc(tasks.createdAt));
  }

  async getTasksByProducer(producerId: string): Promise<Task[]> {
    return await db
      .select()
      .from(tasks)
      .where(eq(tasks.assignedTo, producerId))
      .orderBy(desc(tasks.createdAt));
  }

  // Task Template operations
  async getTaskTemplates(stage?: string, checkpointType?: string): Promise<TaskTemplate[]> {
    let query = db.select().from(taskTemplates).where(eq(taskTemplates.isActive, true));

    if (stage) {
      query = query.where(and(
        eq(taskTemplates.isActive, true),
        eq(taskTemplates.stage, stage as any)
      ));
    }

    if (checkpointType) {
      query = query.where(and(
        eq(taskTemplates.isActive, true),
        eq(taskTemplates.checkpointType, checkpointType)
      ));
    }

    return await query.orderBy(asc(taskTemplates.order));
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
  async getProducerAssignments(producerId?: string, taskId?: number): Promise<ProducerAssignment[]> {
    let query = db.select().from(producerAssignments);

    if (producerId) {
      query = query.where(eq(producerAssignments.producerId, producerId));
    }

    if (taskId) {
      query = query.where(eq(producerAssignments.taskId, taskId));
    }

    return await query.orderBy(desc(producerAssignments.assignedAt));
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

  // Comment operations
  async getComments(projectId?: number, taskId?: number): Promise<Comment[]> {
    let query = db.select().from(comments);

    if (projectId) {
      query = query.where(eq(comments.projectId, projectId));
    }

    if (taskId) {
      query = query.where(eq(comments.taskId, taskId));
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

  async updateComment(id: number, comment: Partial<InsertComment>): Promise<Comment> {
    const [updated] = await db
      .update(comments)
      .set({ ...comment, updatedAt: new Date() })
      .where(eq(comments.id, id))
      .returning();
    return updated;
  }

  // Notification operations
  async getUserNotifications(userId: string): Promise<Notification[]> {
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

  async markNotificationRead(id: number): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, id));
  }

  // Onboarding operations
  async getOnboardingProgress(userId?: string, projectId?: number): Promise<OnboardingProgress[]> {
    let query = db.select().from(onboardingProgress);

    if (userId) {
      query = query.where(eq(onboardingProgress.userId, userId));
    }

    if (projectId) {
      query = query.where(eq(onboardingProgress.projectId, projectId));
    }

    return await query.orderBy(desc(onboardingProgress.createdAt));
  }

  async createOnboardingProgress(progress: InsertOnboardingProgress): Promise<OnboardingProgress> {
    const [newProgress] = await db
      .insert(onboardingProgress)
      .values(progress)
      .returning();
    return newProgress;
  }

  async updateOnboardingProgress(id: number, progress: Partial<InsertOnboardingProgress>): Promise<OnboardingProgress> {
    const [updated] = await db
      .update(onboardingProgress)
      .set({ ...progress, updatedAt: new Date() })
      .where(eq(onboardingProgress.id, id))
      .returning();
    return updated;
  }

  // HR Performance operations
  async createFeedbackReport(feedback: InsertFeedbackReport): Promise<FeedbackReport> {
    const [newFeedback] = await db
      .insert(feedbackReports)
      .values(feedback)
      .returning();
    return newFeedback;
  }

  async getFeedbackReports(checkpointId?: number, revieweeId?: string): Promise<FeedbackReport[]> {
    let query = db.select().from(feedbackReports);

    if (checkpointId) {
      query = query.where(eq(feedbackReports.checkpointId, checkpointId));
    }

    if (revieweeId) {
      query = query.where(eq(feedbackReports.revieweeId, revieweeId));
    }

    return await query.orderBy(desc(feedbackReports.submittedAt));
  }

  async getProducerLevel(userId: string): Promise<ProducerLevel | undefined> {
    const [level] = await db
      .select()
      .from(producerLevels)
      .where(eq(producerLevels.userId, userId));
    return level;
  }

  async upsertProducerLevel(level: InsertProducerLevel): Promise<ProducerLevel> {
    const [upserted] = await db
      .insert(producerLevels)
      .values(level)
      .onConflictDoUpdate({
        target: producerLevels.userId,
        set: {
          ...level,
          lastUpdated: new Date(),
        },
      })
      .returning();
    return upserted;
  }

  // User Profile operations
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
    const [updated] = await db
      .update(userProfiles)
      .set({ ...profile, updatedAt: new Date() })
      .where(eq(userProfiles.userId, userId))
      .returning();
    return updated;
  }

  // Producer Skill Assessment operations
  async getProducerSkillAssessments(producerId: string): Promise<ProducerSkillAssessment[]> {
    return await db
      .select()
      .from(producerSkillAssessments)
      .where(eq(producerSkillAssessments.producerId, producerId))
      .orderBy(desc(producerSkillAssessments.lastUpdated));
  }

  async createProducerSkillAssessment(assessment: InsertProducerSkillAssessment): Promise<ProducerSkillAssessment> {
    const [newAssessment] = await db
      .insert(producerSkillAssessments)
      .values(assessment)
      .returning();
    return newAssessment;
  }

  async updateProducerSkillAssessment(id: number, assessment: Partial<InsertProducerSkillAssessment>): Promise<ProducerSkillAssessment> {
    const [updated] = await db
      .update(producerSkillAssessments)
      .set({ ...assessment, lastUpdated: new Date() })
      .where(eq(producerSkillAssessments.id, id))
      .returning();
    return updated;
  }
}

export const storage = new StorageV2();