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
  decimal,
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
export const userRoleEnum = pgEnum("user_role", ["stakeholder", "director", "project_manager", "producer", "hr"]);

// Idea/Objective type enum
export const ideaObjectiveTypeEnum = pgEnum("idea_objective_type", ["idea", "objective"]);

// Idea/Objective status enum
export const ideaObjectiveStatusEnum = pgEnum("idea_objective_status", [
  "submitted", 
  "under_review", 
  "approved", 
  "in_development", 
  "completed", 
  "rejected"
]);

// Project stage enum (5-stage CRTV workflow)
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
  "creator",
  "strategist",
  "analyst"
]);

// Producer type enum (more specific roles)
export const producerTypeEnum = pgEnum("producer_type", [
  "ux_designer",
  "graphic_designer",
  "brand_designer",
  "content_writer",
  "social_media_manager",
  "seo_specialist",
  "frontend_developer",
  "backend_developer",
  "fullstack_developer",
  "video_creator",
  "photographer",
  "copywriter",
  "data_analyst",
  "marketing_strategist"
]);

// Creative specialization enum (14 skill-based options for creatives)
export const creativeSpecializationEnum = pgEnum("creative_specialization", [
  "video_editor",
  "graphic_designer",
  "web_developer",
  "copywriter",
  "ui_ux_designer",
  "motion_graphics_artist",
  "social_media_manager",
  "content_creator",
  "seo_specialist",
  "brand_strategist",
  "photographer",
  "audio_engineer",
  "3d_artist",
  "marketing_analyst"
]);

// Project status enum
export const projectStatusEnum = pgEnum("project_status", [
  "not_started", 
  "in_progress", 
  "on_hold", 
  "completed", 
  "cancelled"
]);

// Checkpoint status enum
export const checkpointStatusEnum = pgEnum("checkpoint_status", [
  "pending", 
  "in_progress", 
  "review", 
  "approved", 
  "revision_needed", 
  "completed"
]);

// Task priority enum
export const taskPriorityEnum = pgEnum("task_priority", ["low", "medium", "high", "urgent"]);

// Task status enum
export const taskStatusEnum = pgEnum("task_status", ["pending", "assigned", "in_progress", "review", "completed", "blocked"]);

// Onboarding phase enum
export const onboardingPhaseEnum = pgEnum("onboarding_phase", ["phase_zero", "phase_one", "phase_two", "phase_three", "phase_four"]);

// HR Performance System Enums
export const roleTaggedAsEnum = pgEnum("role_tagged_as", ["producer", "director", "project_manager"]);
export const producerTierEnum = pgEnum("producer_tier", ["1", "2", "3", "4", "5"]);

// Authentication method enum
export const authMethodEnum = pgEnum("auth_method", ["replit", "username_password"]);

// Users table (supports both Replit Auth and username/password)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  username: varchar("username").unique(), // For username/password auth
  passwordHash: varchar("password_hash"), // For username/password auth
  authMethod: authMethodEnum("auth_method").default("replit"),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: userRoleEnum("role").default("stakeholder"),
  producerCategory: producerCategoryEnum("producer_category"),
  producerType: producerTypeEnum("producer_type"), // Specific producer role
  creativeSpecialization: creativeSpecializationEnum("creative_specialization"), // For creative producers
  skillTier: producerTierEnum("skill_tier").default("3"), // 1-5 tier rating from assessment
  skillTags: jsonb("skill_tags"), // Array of skills for task matching
  availability: boolean("availability").default(true),
  performanceRating: integer("performance_rating").default(5), // 1-10 scale
  maxActiveProjects: integer("max_active_projects").default(5), // Workload management
  onboardingCompleted: boolean("onboarding_completed").default(false),
  isAccountPending: boolean("is_account_pending").default(false), // For anonymous submissions
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Idea/Objective table - Core submission entity
export const ideaObjectives = pgTable("idea_objectives", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  type: ideaObjectiveTypeEnum("type").notNull(), // 'idea' or 'objective'
  submittedById: varchar("submitted_by_id").references(() => users.id),
  submitterEmail: varchar("submitter_email"), // For anonymous submissions
  isAnonymous: boolean("is_anonymous").default(false),
  status: ideaObjectiveStatusEnum("status").default("submitted"),
  currentStage: integer("current_stage").default(1), // 1-5 representing progress
  targetAudience: text("target_audience"),
  budget: varchar("budget", { length: 100 }),
  timeline: varchar("timeline", { length: 100 }),
  businessCase: text("business_case"),
  expectedOutcomes: jsonb("expected_outcomes"), // Array of expected results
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
  // Metadata
  approvedAt: timestamp("approved_at"),
  completedAt: timestamp("completed_at"),
  rejectedAt: timestamp("rejected_at"),
  rejectionReason: text("rejection_reason"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Projects table - Now represents individual development phases
export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  ideaObjectiveId: integer("idea_objective_id").references(() => ideaObjectives.id).notNull(),
  phaseNumber: integer("phase_number").notNull(), // 1-5 for each stage
  phaseTitle: varchar("phase_title", { length: 255 }).notNull(),
  stage: projectStageEnum("stage").notNull(),
  description: text("description"),
  status: projectStatusEnum("status").default("not_started"),
  directorId: varchar("director_id").references(() => users.id),
  projectManagerId: varchar("project_manager_id").references(() => users.id),
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  completedAt: timestamp("completed_at"),
  budget: integer("budget"), // Phase-specific budget
  deliverables: jsonb("deliverables"), // Expected deliverables for this phase
  kpis: jsonb("kpis"), // Key performance indicators
  progress: integer("progress").default(0), // 0-100 percentage
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Checkpoints table - Key delivery nodes within each project phase
export const checkpoints = pgTable("checkpoints", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  dueDate: timestamp("due_date"),
  requiredRoles: jsonb("required_roles"), // Array of producer types needed
  status: checkpointStatusEnum("status").default("pending"),
  completionPercentage: integer("completion_percentage").default(0),
  deliverables: jsonb("deliverables"), // Expected outputs
  acceptanceCriteria: jsonb("acceptance_criteria"), // Criteria for approval
  order: integer("order").notNull(), // Order within the project phase
  completedAt: timestamp("completed_at"),
  approvedAt: timestamp("approved_at"),
  approvedById: varchar("approved_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Project Tags table - Many-to-many relationship between projects and users
export const projectTags = pgTable("project_tags", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  roleTaggedAs: userRoleEnum("role_tagged_as").notNull(), // Role in this specific project
  isPrimary: boolean("is_primary").default(false), // Primary vs secondary assignment
  taggedAt: timestamp("tagged_at").defaultNow(),
  taggedById: varchar("tagged_by_id").references(() => users.id),
  notes: text("notes"), // Any specific notes about this assignment
});

// Tasks table - Unit of execution assigned to producers
export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  checkpointId: integer("checkpoint_id").references(() => checkpoints.id).notNull(),
  projectId: integer("project_id").references(() => projects.id).notNull(), // Denormalized for easier queries
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  producerType: producerTypeEnum("producer_type"), // Required producer type
  requiredSkills: jsonb("required_skills"), // Array of required skills
  status: taskStatusEnum("status").default("pending"),
  priority: taskPriorityEnum("priority").default("medium"),
  assignedTo: varchar("assigned_to").references(() => users.id),
  assignedBy: varchar("assigned_by").references(() => users.id),
  assignmentMethod: varchar("assignment_method", { length: 50 }), // 'manual', 'auto', 'volunteered'
  dueDate: timestamp("due_date"),
  completedAt: timestamp("completed_at"),
  estimatedHours: integer("estimated_hours"),
  actualHours: integer("actual_hours"),
  dependencies: jsonb("dependencies"), // Array of task IDs this depends on
  deliverables: text("deliverables"), // What needs to be delivered
  assets: jsonb("assets"), // Array of asset URLs/references
  thread: jsonb("thread"), // Communication thread/history
  reviewedAt: timestamp("reviewed_at"),
  reviewedById: varchar("reviewed_by_id").references(() => users.id),
  reviewNotes: text("review_notes"),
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

// Task Templates table - Predefined task templates for each checkpoint type
export const taskTemplates = pgTable("task_templates", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  stage: projectStageEnum("stage").notNull(),
  checkpointType: varchar("checkpoint_type", { length: 100 }), // Type of checkpoint this applies to
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  producerType: producerTypeEnum("producer_type"),
  requiredSkills: jsonb("required_skills"),
  estimatedHours: integer("estimated_hours"),
  deliverables: text("deliverables"),
  order: integer("order"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Producer Assignments table - Track producer workload and assignments
export const producerAssignments = pgTable("producer_assignments", {
  id: serial("id").primaryKey(),
  producerId: varchar("producer_id").references(() => users.id).notNull(),
  taskId: integer("task_id").references(() => tasks.id).notNull(),
  assignedAt: timestamp("assigned_at").defaultNow(),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  hoursLogged: integer("hours_logged").default(0),
  performanceRating: integer("performance_rating"), // 1-10 for this specific task
  notes: text("notes"),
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

// User preferences table
export const userPreferences = pgTable("user_preferences", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id", { length: 255 }).notNull().references(() => users.id),
  preferences: jsonb("preferences").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// HR Performance System Tables

// Feedback Reports table - Checkpoint-level performance feedback
export const feedbackReports = pgTable("feedback_reports", {
  id: serial("id").primaryKey(),
  checkpointId: integer("checkpoint_id").references(() => checkpoints.id).notNull(),
  projectId: integer("project_id").references(() => projects.id).notNull(),
  reviewerId: varchar("reviewer_id").references(() => users.id).notNull(),
  revieweeId: varchar("reviewee_id").references(() => users.id).notNull(),
  roleTaggedAs: roleTaggedAsEnum("role_tagged_as").notNull(),
  qualityScore: integer("quality_score").notNull(), // 1-5 scale
  timelinessScore: integer("timeliness_score").notNull(), // 1-5 scale
  collabScore: integer("collab_score").notNull(), // 1-5 scale
  comments: text("comments"),
  submittedAt: timestamp("submitted_at").defaultNow().notNull(),
});

// Producer Levels table - Track producer tier ratings
export const producerLevels = pgTable("producer_levels", {
  userId: varchar("user_id").references(() => users.id).primaryKey(),
  tier: producerTierEnum("tier").notNull().default("3"), // Default to middle tier
  averageQuality: decimal("average_quality", { precision: 3, scale: 2 }),
  averageTimeliness: decimal("average_timeliness", { precision: 3, scale: 2 }),
  averageCollab: decimal("average_collab", { precision: 3, scale: 2 }),
  totalFeedbacks: integer("total_feedbacks").default(0),
  lastCalculated: timestamp("last_calculated"),
  lastUpdated: timestamp("last_updated").defaultNow(),
});

// User Profile table for extended user information
export const userProfiles = pgTable("user_profiles", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull().unique(),
  profileImage: text("profile_image"),
  skills: text("skills").array(),
  abilities: text("abilities").array(),
  bio: text("bio"),
  pronouns: text("pronouns"),
  timezone: text("timezone"),
  linkedinUrl: text("linkedin_url"),
  portfolioUrl: text("portfolio_url"),
  availability: jsonb("availability"),
  modePreference: varchar("mode_preference", { length: 10 }).notNull().default("light"),
  level: integer("level").notNull().default(1),
  isPublic: boolean("is_public").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Producer Skill Assessments table for AI-powered evaluation
export const producerSkillAssessments = pgTable("producer_skill_assessments", {
  id: serial("id").primaryKey(),
  producerId: varchar("producer_id").references(() => users.id).notNull(),
  skillCategory: producerTypeEnum("skill_category").notNull(), // Maps to 14 producer types
  creativeSpecialization: creativeSpecializationEnum("creative_specialization"), // Specific creative skill
  aiScore: decimal("ai_score", { precision: 3, scale: 2 }), // 1-10 AI assessment score
  confidenceLevel: decimal("confidence_level", { precision: 3, scale: 2 }), // AI confidence 0-1
  assessmentReason: text("assessment_reason"), // AI explanation of scoring
  workSampleUrl: text("work_sample_url"), // URL to portfolio/sample work
  workSampleFile: text("work_sample_file"), // Uploaded file path
  experienceDescription: text("experience_description"), // Text description of experience
  aiAssessmentRaw: jsonb("ai_assessment_raw"), // Full AI response
  // Quality effort metrics
  technicalSkill: integer("technical_skill"), // 1-10 technical proficiency
  creativity: integer("creativity"), // 1-10 creative approach
  attentionToDetail: integer("attention_to_detail"), // 1-10 detail orientation
  problemSolving: integer("problem_solving"), // 1-10 problem-solving ability
  industryKnowledge: integer("industry_knowledge"), // 1-10 domain expertise
  overallTier: producerTierEnum("overall_tier"), // Calculated tier 1-5
  // Task performance tracking
  tasksCompleted: integer("tasks_completed").default(0),
  averageTaskRating: decimal("average_task_rating", { precision: 3, scale: 2 }),
  onTimeDeliveryRate: decimal("on_time_delivery_rate", { precision: 3, scale: 2 }), // 0-1 percentage
  revisionRate: decimal("revision_rate", { precision: 3, scale: 2 }), // 0-1 percentage
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Anonymous Submissions table for tracking pre-account submissions
export const anonymousSubmissions = pgTable("anonymous_submissions", {
  id: serial("id").primaryKey(),
  email: varchar("email").notNull(),
  ideaObjectiveId: integer("idea_objective_id").references(() => ideaObjectives.id).notNull(),
  accountCreated: boolean("account_created").default(false),
  userId: varchar("user_id").references(() => users.id), // Set when account is created
  createdAt: timestamp("created_at").defaultNow(),
  convertedAt: timestamp("converted_at"), // When account was created
});

// Relations
export const usersRelations = relations(users, ({ many, one }) => ({
  submittedIdeas: many(ideaObjectives),
  directorProjects: many(projects, { relationName: "directorProjects" }),
  managedProjects: many(projects, { relationName: "managedProjects" }),
  projectTags: many(projectTags),
  assignedTasks: many(tasks, { relationName: "assignedTasks" }),
  createdTasks: many(tasks, { relationName: "createdTasks" }),
  reviewedTasks: many(tasks, { relationName: "reviewedTasks" }),
  approvedCheckpoints: many(checkpoints),
  comments: many(comments),
  onboardingProgress: many(onboardingProgress),
  notifications: many(notifications),
  producerAssignments: many(producerAssignments),
  reviewsGiven: many(feedbackReports, { relationName: "reviewsGiven" }),
  reviewsReceived: many(feedbackReports, { relationName: "reviewsReceived" }),
  producerLevel: one(producerLevels),
  profile: one(userProfiles),
}));

export const ideaObjectivesRelations = relations(ideaObjectives, ({ one, many }) => ({
  submittedBy: one(users, {
    fields: [ideaObjectives.submittedById],
    references: [users.id],
  }),
  projects: many(projects),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  ideaObjective: one(ideaObjectives, {
    fields: [projects.ideaObjectiveId],
    references: [ideaObjectives.id],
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
  checkpoints: many(checkpoints),
  tasks: many(tasks),
  projectTags: many(projectTags),
  comments: many(comments),
  notifications: many(notifications),
}));

export const checkpointsRelations = relations(checkpoints, ({ one, many }) => ({
  project: one(projects, {
    fields: [checkpoints.projectId],
    references: [projects.id],
  }),
  approvedBy: one(users, {
    fields: [checkpoints.approvedById],
    references: [users.id],
  }),
  tasks: many(tasks),
  feedbackReports: many(feedbackReports),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  checkpoint: one(checkpoints, {
    fields: [tasks.checkpointId],
    references: [checkpoints.id],
  }),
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
  reviewedBy: one(users, {
    fields: [tasks.reviewedById],
    references: [users.id],
    relationName: "reviewedTasks",
  }),
  comments: many(comments),
  notifications: many(notifications),
  producerAssignments: many(producerAssignments),
}));

export const projectTagsRelations = relations(projectTags, ({ one }) => ({
  project: one(projects, {
    fields: [projectTags.projectId],
    references: [projects.id],
  }),
  user: one(users, {
    fields: [projectTags.userId],
    references: [users.id],
  }),
  taggedBy: one(users, {
    fields: [projectTags.taggedById],
    references: [users.id],
  }),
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

export const producerAssignmentsRelations = relations(producerAssignments, ({ one }) => ({
  producer: one(users, {
    fields: [producerAssignments.producerId],
    references: [users.id],
  }),
  task: one(tasks, {
    fields: [producerAssignments.taskId],
    references: [tasks.id],
  }),
}));

export const taskTemplatesRelations = relations(taskTemplates, ({ many }) => ({
  // Task templates don't have direct relations but are used for generation
}));

// HR Performance System Relations
export const feedbackReportsRelations = relations(feedbackReports, ({ one }) => ({
  checkpoint: one(checkpoints, {
    fields: [feedbackReports.checkpointId],
    references: [checkpoints.id],
  }),
  project: one(projects, {
    fields: [feedbackReports.projectId],
    references: [projects.id],
  }),
  reviewer: one(users, {
    fields: [feedbackReports.reviewerId],
    references: [users.id],
    relationName: "reviewsGiven",
  }),
  reviewee: one(users, {
    fields: [feedbackReports.revieweeId],
    references: [users.id],
    relationName: "reviewsReceived",
  }),
}));

export const producerLevelsRelations = relations(producerLevels, ({ one }) => ({
  user: one(users, {
    fields: [producerLevels.userId],
    references: [users.id],
  }),
}));

export const userProfilesRelations = relations(userProfiles, ({ one }) => ({
  user: one(users, {
    fields: [userProfiles.userId],
    references: [users.id],
  }),
}));

export const producerSkillAssessmentsRelations = relations(producerSkillAssessments, ({ one }) => ({
  producer: one(users, {
    fields: [producerSkillAssessments.producerId],
    references: [users.id],
  }),
}));

export const anonymousSubmissionsRelations = relations(anonymousSubmissions, ({ one }) => ({
  ideaObjective: one(ideaObjectives, {
    fields: [anonymousSubmissions.ideaObjectiveId],
    references: [ideaObjectives.id],
  }),
  user: one(users, {
    fields: [anonymousSubmissions.userId],
    references: [users.id],
  }),
}));

// Zod schemas
export const insertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
});

export const insertIdeaObjectiveSchema = createInsertSchema(ideaObjectives).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  type: z.enum(["idea", "objective"]),
});

export const insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCheckpointSchema = createInsertSchema(checkpoints).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProjectTagSchema = createInsertSchema(projectTags).omit({
  id: true,
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTaskTemplateSchema = createInsertSchema(taskTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProducerAssignmentSchema = createInsertSchema(producerAssignments).omit({
  id: true,
  assignedAt: true,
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

// HR Performance System Schemas
export const insertFeedbackReportSchema = createInsertSchema(feedbackReports).omit({
  id: true,
  submittedAt: true,
}).extend({
  qualityScore: z.number().min(1).max(5),
  timelinessScore: z.number().min(1).max(5),
  collabScore: z.number().min(1).max(5),
});

export const insertProducerLevelSchema = createInsertSchema(producerLevels).omit({
  lastUpdated: true,
});

// User Profile Schema
export const insertUserProfileSchema = createInsertSchema(userProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Producer Skill Assessment Schema
export const insertProducerSkillAssessmentSchema = createInsertSchema(producerSkillAssessments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Anonymous Submission Schema
export const insertAnonymousSubmissionSchema = createInsertSchema(anonymousSubmissions).omit({
  id: true,
  createdAt: true,
  convertedAt: true,
});

// Types
export type UpsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertIdeaObjective = z.infer<typeof insertIdeaObjectiveSchema>;
export type IdeaObjective = typeof ideaObjectives.$inferSelect;
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projects.$inferSelect;
export type InsertCheckpoint = z.infer<typeof insertCheckpointSchema>;
export type Checkpoint = typeof checkpoints.$inferSelect;
export type InsertProjectTag = z.infer<typeof insertProjectTagSchema>;
export type ProjectTag = typeof projectTags.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type Task = typeof tasks.$inferSelect;
export type InsertTaskTemplate = z.infer<typeof insertTaskTemplateSchema>;
export type TaskTemplate = typeof taskTemplates.$inferSelect;
export type InsertProducerAssignment = z.infer<typeof insertProducerAssignmentSchema>;
export type ProducerAssignment = typeof producerAssignments.$inferSelect;
export type InsertComment = z.infer<typeof insertCommentSchema>;
export type Comment = typeof comments.$inferSelect;
export type InsertOnboardingProgress = z.infer<typeof insertOnboardingProgressSchema>;
export type OnboardingProgress = typeof onboardingProgress.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;
export type InsertFeedbackReport = z.infer<typeof insertFeedbackReportSchema>;
export type FeedbackReport = typeof feedbackReports.$inferSelect;
export type InsertProducerLevel = z.infer<typeof insertProducerLevelSchema>;
export type ProducerLevel = typeof producerLevels.$inferSelect;
export type InsertUserProfile = z.infer<typeof insertUserProfileSchema>;
export type UserProfile = typeof userProfiles.$inferSelect;
export type InsertProducerSkillAssessment = z.infer<typeof insertProducerSkillAssessmentSchema>;
export type ProducerSkillAssessment = typeof producerSkillAssessments.$inferSelect;
export type InsertAnonymousSubmission = z.infer<typeof insertAnonymousSubmissionSchema>;
export type AnonymousSubmission = typeof anonymousSubmissions.$inferSelect;
