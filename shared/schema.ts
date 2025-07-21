import {
  pgTable,
  text,
  varchar,
  timestamp,
  jsonb,
  index,
  serial,
  integer,
  boolean,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User roles enum
export const userRoleEnum = pgEnum("user_role", ["stakeholder", "director", "project_manager", "producer"]);

// Project type enum to distinguish ideas vs objectives
export const projectTypeEnum = pgEnum("project_type", ["idea", "objective"]);

// Project stage enum (following CRTV workflow structure)
export const projectStageEnum = pgEnum("project_stage", [
  "idea_inception", 
  "product_brand_design", 
  "campaign_development", 
  "campaign_production", 
  "launch_market_penetration"
]);

// Producer category enum for task assignment
export const producerCategoryEnum = pgEnum("producer_category", [
  "designer", 
  "marketer", 
  "developer", 
  "creator"
]);

// Project phase enum for organized breakdown (legacy - will migrate to stages)
export const projectPhaseEnum = pgEnum("project_phase", ["design", "development", "deployment"]);

// Project status enum
export const projectStatusEnum = pgEnum("project_status", ["submitted", "approved", "in_progress", "review", "completed"]);

// Task priority enum
export const taskPriorityEnum = pgEnum("task_priority", ["low", "medium", "high"]);

// Task status enum
export const taskStatusEnum = pgEnum("task_status", ["pending", "in_progress", "completed", "blocked"]);

// Onboarding phase enum
export const onboardingPhaseEnum = pgEnum("onboarding_phase", ["phase_zero", "phase_one", "phase_two", "phase_three", "phase_four"]);

// Users table (required for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: userRoleEnum("role").default("stakeholder"),
  producerCategory: producerCategoryEnum("producer_category"),
  skillTags: jsonb("skill_tags"), // Array of skills for task matching
  availability: boolean("availability").default(true),
  performanceRating: integer("performance_rating").default(5), // 1-10 scale
  onboardingCompleted: boolean("onboarding_completed").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Projects table
export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  type: projectTypeEnum("type").notNull(), // idea or objective
  status: projectStatusEnum("status").default("submitted"),
  phase: projectPhaseEnum("phase").default("design"),
  priority: taskPriorityEnum("priority").default("medium"),
  stakeholderId: varchar("stakeholder_id").references(() => users.id),
  directorId: varchar("director_id").references(() => users.id),
  projectManagerId: varchar("project_manager_id").references(() => users.id),
  dueDate: timestamp("due_date"),
  completedAt: timestamp("completed_at"),
  brief: text("brief"),
  objectives: jsonb("objectives"),
  goals: jsonb("goals"),
  tags: jsonb("tags"),
  progress: integer("progress").default(0),
  // AI Assessment fields
  qualityScore: integer("quality_score"),
  feasibilityScore: integer("feasibility_score"),
  innovationScore: integer("innovation_score"),
  marketPotential: integer("market_potential"),
  overallScore: integer("overall_score"),
  aiAssessment: text("ai_assessment"),
  recommendations: jsonb("recommendations"),
  risks: jsonb("risks"),
  nextSteps: jsonb("next_steps"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tasks table
export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  status: taskStatusEnum("status").default("pending"),
  priority: taskPriorityEnum("priority").default("medium"),
  assignedTo: varchar("assigned_to").references(() => users.id),
  assignedBy: varchar("assigned_by").references(() => users.id),
  dueDate: timestamp("due_date"),
  completedAt: timestamp("completed_at"),
  estimatedHours: integer("estimated_hours"),
  actualHours: integer("actual_hours"),
  dependencies: jsonb("dependencies"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Comments table
export const comments = pgTable("comments", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id),
  taskId: integer("task_id").references(() => tasks.id),
  userId: varchar("user_id").references(() => users.id),
  content: text("content").notNull(),
  parentId: integer("parent_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Onboarding progress table
export const onboardingProgress = pgTable("onboarding_progress", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  projectId: integer("project_id").references(() => projects.id),
  phase: onboardingPhaseEnum("phase").notNull(),
  status: varchar("status", { length: 50 }).default("pending"),
  data: jsonb("data"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Project Stages table (implementing CRTV workflow structure)
export const projectStages = pgTable("project_stages", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id),
  stage: projectStageEnum("stage").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  status: taskStatusEnum("status").default("pending"),
  order: integer("order").notNull(), // 1-5 for the 5 stages
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  completedAt: timestamp("completed_at"),
  deliverables: jsonb("deliverables"), // Expected outcomes
  kpis: jsonb("kpis"), // Key performance indicators
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Enhanced Tasks table (now linked to stages)
export const enhancedTasks = pgTable("enhanced_tasks", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id),
  stageId: integer("stage_id").references(() => projectStages.id),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  status: taskStatusEnum("status").default("pending"),
  priority: taskPriorityEnum("priority").default("medium"),
  skillsRequired: jsonb("skills_required"), // Array of required skills
  producerCategory: producerCategoryEnum("producer_category"), // Target producer type
  assignedTo: varchar("assigned_to").references(() => users.id),
  assignedBy: varchar("assigned_by").references(() => users.id),
  deliverable: text("deliverable"), // What needs to be delivered
  dueDate: timestamp("due_date"),
  completedAt: timestamp("completed_at"),
  estimatedHours: integer("estimated_hours"),
  actualHours: integer("actual_hours"),
  dependencies: jsonb("dependencies"), // Array of task IDs this depends on
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Objectives table (implementing Ideas → Objectives → Projects flow)
export const objectives = pgTable("objectives", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  kpis: jsonb("kpis"), // Key performance indicators
  targetDate: timestamp("target_date"),
  status: taskStatusEnum("status").default("pending"),
  order: integer("order"), // Order within project
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Notifications table
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content"),
  type: varchar("type", { length: 50 }).notNull(),
  isRead: boolean("is_read").default(false),
  relatedProjectId: integer("related_project_id").references(() => projects.id),
  relatedTaskId: integer("related_task_id").references(() => tasks.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  stakeholderProjects: many(projects, { relationName: "stakeholderProjects" }),
  directorProjects: many(projects, { relationName: "directorProjects" }),
  managedProjects: many(projects, { relationName: "managedProjects" }),
  assignedTasks: many(tasks, { relationName: "assignedTasks" }),
  createdTasks: many(tasks, { relationName: "createdTasks" }),
  comments: many(comments),
  onboardingProgress: many(onboardingProgress),
  notifications: many(notifications),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  stakeholder: one(users, {
    fields: [projects.stakeholderId],
    references: [users.id],
    relationName: "stakeholderProjects",
  }),
  director: one(users, {
    fields: [projects.directorId],
    references: [users.id],
    relationName: "directorProjects",
  }),
  projectManager: one(users, {
    fields: [projects.projectManagerId],
    references: [users.id],
    relationName: "managedProjects",
  }),
  tasks: many(tasks),
  comments: many(comments),
  onboardingProgress: many(onboardingProgress),
  notifications: many(notifications),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  project: one(projects, {
    fields: [tasks.projectId],
    references: [projects.id],
  }),
  assignedTo: one(users, {
    fields: [tasks.assignedTo],
    references: [users.id],
    relationName: "assignedTasks",
  }),
  assignedBy: one(users, {
    fields: [tasks.assignedBy],
    references: [users.id],
    relationName: "createdTasks",
  }),
  comments: many(comments),
  notifications: many(notifications),
}));

export const commentsRelations = relations(comments, ({ one, many }) => ({
  project: one(projects, {
    fields: [comments.projectId],
    references: [projects.id],
  }),
  task: one(tasks, {
    fields: [comments.taskId],
    references: [tasks.id],
  }),
  user: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
  parent: one(comments, {
    fields: [comments.parentId],
    references: [comments.id],
  }),
  replies: many(comments),
}));

export const onboardingProgressRelations = relations(onboardingProgress, ({ one }) => ({
  user: one(users, {
    fields: [onboardingProgress.userId],
    references: [users.id],
  }),
  project: one(projects, {
    fields: [onboardingProgress.projectId],
    references: [projects.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  project: one(projects, {
    fields: [notifications.relatedProjectId],
    references: [projects.id],
  }),
  task: one(tasks, {
    fields: [notifications.relatedTaskId],
    references: [tasks.id],
  }),
}));

// Add relations for new tables
export const projectStagesRelations = relations(projectStages, ({ one, many }) => ({
  project: one(projects, {
    fields: [projectStages.projectId],
    references: [projects.id],
  }),
  tasks: many(enhancedTasks),
}));

export const enhancedTasksRelations = relations(enhancedTasks, ({ one }) => ({
  project: one(projects, {
    fields: [enhancedTasks.projectId],
    references: [projects.id],
  }),
  stage: one(projectStages, {
    fields: [enhancedTasks.stageId],
    references: [projectStages.id],
  }),
  assignedTo: one(users, {
    fields: [enhancedTasks.assignedTo],
    references: [users.id],
  }),
  assignedBy: one(users, {
    fields: [enhancedTasks.assignedBy],
    references: [users.id],
  }),
}));

export const objectivesRelations = relations(objectives, ({ one }) => ({
  project: one(projects, {
    fields: [objectives.projectId],
    references: [projects.id],
  }),
}));

// Zod schemas
export const insertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
});

export const insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  type: z.enum(["idea", "objective"]),
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCommentSchema = createInsertSchema(comments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertOnboardingProgressSchema = createInsertSchema(onboardingProgress).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projects.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type Task = typeof tasks.$inferSelect;
export type InsertComment = z.infer<typeof insertCommentSchema>;
export type Comment = typeof comments.$inferSelect;
export type InsertOnboardingProgress = z.infer<typeof insertOnboardingProgressSchema>;
export type OnboardingProgress = typeof onboardingProgress.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

// Enhanced schemas for new tables
export const insertProjectStageSchema = createInsertSchema(projectStages).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEnhancedTaskSchema = createInsertSchema(enhancedTasks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertObjectiveSchema = createInsertSchema(objectives).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Enhanced types
export type InsertProjectStage = z.infer<typeof insertProjectStageSchema>;
export type ProjectStage = typeof projectStages.$inferSelect;
export type InsertEnhancedTask = z.infer<typeof insertEnhancedTaskSchema>;
export type EnhancedTask = typeof enhancedTasks.$inferSelect;
export type InsertObjective = z.infer<typeof insertObjectiveSchema>;
export type Objective = typeof objectives.$inferSelect;
