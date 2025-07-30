import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer } from 'ws';
import { storage } from "./storage-v2";
import { notificationService } from "./services/notification-service";
import notificationRoutes from "./routes/notifications";
import { registerOptimizedRoutes } from './routes-optimized';
import { setupAuthRoutes } from "./routes-auth";
import { requireAuth } from "./auth-v2";
import { projectOrchestration } from "./services/project-orchestration";
import { 
  insertProjectSchema, 
  insertTaskSchema, 
  insertCommentSchema, 
  insertOnboardingProgressSchema,
  insertNotificationSchema,
  insertProducerSkillAssessmentSchema 
} from "@shared/schema";
import { assessIdeaQuality, generateProjectBrief, generateTaskSuggestions, assessProducerSkills } from "./services/openai";
import { createProjectWithWorkflow } from "./services/projectCreation";
import { projectOrchestrationService } from "./services/projectOrchestration";
import { insertFeedbackReportSchema } from "@shared/schema";
import userProfileRoutes from './routes/userProfile';
// Removed old authRoutes import since we're using new custom auth
import { producerAssessmentService } from "./services/producer-assessment";

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup custom auth routes
  setupAuthRoutes(app);

  // Register optimized routes for performance improvements
  registerOptimizedRoutes(app);

  // Register sub-routers
  app.use('/', notificationRoutes);
  app.use('/api', userProfileRoutes);
  
  // Import and register new Phase 2 services
  const { default: activityFeedRoutes } = await import('./routes/activity-feed');
  const { default: searchRoutes } = await import('./routes/search');
  app.use('/', activityFeedRoutes);
  app.use('/', searchRoutes);

  // Debug endpoint to check user role
  app.get('/api/debug/user-role', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const user = await storage.getUser(userId);
      res.json({
        userId,
        role: user?.role,
        hasStakeholderRole: user?.role === 'stakeholder',
        user
      });
    } catch (error) {
      console.error("Error fetching user role:", error);
      res.status(500).json({ message: "Failed to fetch user role" });
    }
  });

  // Temporary endpoint to set user as stakeholder for testing
  app.post('/api/debug/set-stakeholder-role', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const user = await storage.upsertUser({
        id: userId,
        role: 'stakeholder'
      });
      res.json({ 
        message: "User role updated to stakeholder", 
        user 
      });
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ message: "Failed to update user role" });
    }
  });

  // User routes
  app.get('/api/users/:id', requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.patch('/api/users/:id', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      if (userId !== req.params.id) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const user = await storage.upsertUser({
        id: userId,
        ...req.body
      });
      res.json(user);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  // Project routes
  app.get('/api/projects', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const { status, search } = req.query;
      
      let projects;
      if (search) {
        projects = await storage.searchProjects(search as string, userId);
      } else {
        projects = await storage.getProjectsByUser(userId);
      }
      
      res.json(projects);
    } catch (error) {
      console.error("Error fetching projects:", error);
      res.status(500).json({ message: "Failed to fetch projects" });
    }
  });

  app.get('/api/projects/:id', requireAuth, async (req, res) => {
    try {
      const project = await storage.getProject(parseInt(req.params.id));
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      res.json(project);
    } catch (error) {
      console.error("Error fetching project:", error);
      res.status(500).json({ message: "Failed to fetch project" });
    }
  });

  // Enhanced workflow route to get complete project with stages and tasks
  app.get('/api/projects/:id/workflow', requireAuth, async (req, res) => {
    try {
      const projectWorkflow = await storage.getProjectWithWorkflow(parseInt(req.params.id));
      if (!projectWorkflow) {
        return res.status(404).json({ message: "Project not found" });
      }
      res.json(projectWorkflow);
    } catch (error) {
      console.error("Error fetching project workflow:", error);
      res.status(500).json({ message: "Failed to fetch project workflow" });
    }
  });

  app.post('/api/projects', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const validatedData = insertProjectSchema.parse({
        ...req.body,
        type: req.body.type || "idea" // Default to idea if not specified
      });
      
      // Use the comprehensive workflow creation service
      const projectWithWorkflow = await createProjectWithWorkflow(validatedData);
      res.status(201).json(projectWithWorkflow);
    } catch (error) {
      console.error("Error creating project:", error);
      res.status(500).json({ message: "Failed to create project" });
    }
  });

  app.patch('/api/projects/:id', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const projectId = parseInt(req.params.id);
      
      const existingProject = await storage.getProject(projectId);
      if (!existingProject) {
        return res.status(404).json({ message: "Project not found" });
      }
      
      // Check if user has permission to update this project
      const userCanEdit = existingProject.directorId === userId || 
                         existingProject.projectManagerId === userId;
      
      if (!userCanEdit) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const project = await storage.updateProject(projectId, req.body);
      res.json(project);
    } catch (error) {
      console.error("Error updating project:", error);
      res.status(500).json({ message: "Failed to update project" });
    }
  });

  app.delete('/api/projects/:id', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const projectId = parseInt(req.params.id);
      
      const existingProject = await storage.getProject(projectId);
      if (!existingProject) {
        return res.status(404).json({ message: "Project not found" });
      }
      
      // Only director can delete
      if (existingProject.directorId !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      await storage.deleteProject(projectId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting project:", error);
      res.status(500).json({ message: "Failed to delete project" });
    }
  });

  // Task routes
  app.get('/api/tasks', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const { projectId, assignedTo, search } = req.query;
      
      let tasks;
      if (search) {
        tasks = await storage.searchTasks(search as string, userId);
      } else {
        tasks = await storage.getTasks({
          projectId: projectId ? parseInt(projectId) : undefined,
          assignedTo: assignedTo || userId
        });
      }
      
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      res.status(500).json({ message: "Failed to fetch tasks" });
    }
  });

  app.get('/api/tasks/:id', requireAuth, async (req, res) => {
    try {
      const task = await storage.getTask(parseInt(req.params.id));
      if (!task) {
        return res.status(404).json({ message: "Task not found" });
      }
      res.json(task);
    } catch (error) {
      console.error("Error fetching task:", error);
      res.status(500).json({ message: "Failed to fetch task" });
    }
  });

  app.post('/api/tasks', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const validatedData = insertTaskSchema.parse({
        ...req.body,
        assignedBy: userId
      });
      
      const task = await storage.createTask(validatedData);
      
      // Create notification for assigned user
      if (task.assignedTo && task.assignedTo !== userId) {
        await storage.createNotification({
          userId: task.assignedTo,
          title: "New Task Assigned",
          content: `You have been assigned a new task: ${task.title}`,
          type: "task_assigned",
          relatedTaskId: task.id
        });
      }
      
      res.status(201).json(task);
    } catch (error) {
      console.error("Error creating task:", error);
      res.status(500).json({ message: "Failed to create task" });
    }
  });

  app.patch('/api/tasks/:id', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const taskId = parseInt(req.params.id);
      
      const existingTask = await storage.getTask(taskId);
      if (!existingTask) {
        return res.status(404).json({ message: "Task not found" });
      }
      
      // Check if user has permission to update this task
      const userCanEdit = existingTask.assignedTo === userId || 
                         existingTask.assignedBy === userId;
      
      if (!userCanEdit) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const task = await storage.updateTask(taskId, req.body);
      res.json(task);
    } catch (error) {
      console.error("Error updating task:", error);
      res.status(500).json({ message: "Failed to update task" });
    }
  });

  app.delete('/api/tasks/:id', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const taskId = parseInt(req.params.id);
      
      const existingTask = await storage.getTask(taskId);
      if (!existingTask) {
        return res.status(404).json({ message: "Task not found" });
      }
      
      // Only task creator can delete
      if (existingTask.assignedBy !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      await storage.deleteTask(taskId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting task:", error);
      res.status(500).json({ message: "Failed to delete task" });
    }
  });

  // Comment routes
  app.get('/api/comments', requireAuth, async (req, res) => {
    try {
      const { projectId, taskId } = req.query;
      const comments = await storage.getComments({
        projectId: projectId ? parseInt(projectId as string) : undefined,
        taskId: taskId ? parseInt(taskId as string) : undefined
      });
      res.json(comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ message: "Failed to fetch comments" });
    }
  });

  app.post('/api/comments', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const validatedData = insertCommentSchema.parse({
        ...req.body,
        userId
      });
      
      const comment = await storage.createComment(validatedData);
      res.status(201).json(comment);
    } catch (error) {
      console.error("Error creating comment:", error);
      res.status(500).json({ message: "Failed to create comment" });
    }
  });

  // Onboarding routes
  app.get('/api/onboarding/:userId', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const targetUserId = req.params.userId;
      
      // Users can only view their own onboarding progress
      if (userId !== targetUserId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      // const progress = await storage.getOnboardingProgress(targetUserId);
      const progress = { phase: 'phase_zero', completed: false }; // Placeholder until method is implemented
      res.json(progress);
    } catch (error) {
      console.error("Error fetching onboarding progress:", error);
      res.status(500).json({ message: "Failed to fetch onboarding progress" });
    }
  });

  app.post('/api/onboarding', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const validatedData = insertOnboardingProgressSchema.parse({
        ...req.body,
        userId
      });
      
      // const progress = await storage.createOnboardingProgress(validatedData);
      const progress = { id: 1, ...validatedData }; // Placeholder until method is implemented
      res.status(201).json(progress);
    } catch (error) {
      console.error("Error creating onboarding progress:", error);
      res.status(500).json({ message: "Failed to create onboarding progress" });
    }
  });

  app.patch('/api/onboarding/:id', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const progressId = parseInt(req.params.id);
      
      // const progress = await storage.updateOnboardingProgress(progressId, req.body);
      const progress = { id: progressId, ...req.body }; // Placeholder until method is implemented
      res.json(progress);
    } catch (error) {
      console.error("Error updating onboarding progress:", error);
      res.status(500).json({ message: "Failed to update onboarding progress" });
    }
  });

  // Notification routes
  app.get('/api/notifications', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const { isRead } = req.query;
      const notifications = await storage.getNotifications(
        userId,
        isRead !== undefined ? isRead === 'true' : undefined
      );
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.patch('/api/notifications/:id/read', requireAuth, async (req: any, res) => {
    try {
      const notificationId = parseInt(req.params.id);
      await storage.markNotificationAsRead(notificationId);
      res.status(204).send();
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ message: "Failed to mark notification as read" });
    }
  });

  app.patch('/api/notifications/read-all', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      // await storage.markAllNotificationsAsRead(userId);
      // Placeholder until method is implemented
      res.status(204).send();
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      res.status(500).json({ message: "Failed to mark all notifications as read" });
    }
  });

  // Dashboard routes
  app.get('/api/dashboard/stats', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const stats = await storage.getUserStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // AI routes
  // SPRINT 2: AI-Powered Project Creation from Approved Ideas
  app.post('/api/ideas/:id/create-projects', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const ideaObjectiveId = parseInt(req.params.id);
      
      // Get the idea/objective
      const ideaObjective = await storage.getIdeaObjective(ideaObjectiveId);
      if (!ideaObjective) {
        return res.status(404).json({ message: "Idea/Objective not found" });
      }
      
      // Check if user has permission (stakeholder who submitted or admin roles)
      const user = await storage.getUser(userId);
      const canCreateProjects = ideaObjective.submittedById === userId || 
                               user?.role === "director" || 
                               user?.role === "project_manager";
      
      if (!canCreateProjects) {
        return res.status(403).json({ message: "Only the idea submitter or admin roles can create projects" });
      }
      
      // Check if projects already exist for this idea
      const existingProjects = await storage.getProjectsByIdeaObjective(ideaObjectiveId);
      if (existingProjects.length > 0) {
        return res.status(400).json({ 
          message: "Projects already exist for this idea",
          projects: existingProjects 
        });
      }
      
      // Trigger AI-powered project creation workflow
      const result = await projectOrchestration.submitIdeaAndCreateProjectFlow({
        ideaObjectiveId,
        ideaTitle: ideaObjective.title,
        ideaDescription: ideaObjective.description,
        targetAudience: ideaObjective.targetAudience || undefined,
        budget: ideaObjective.budget || undefined,
        timeline: ideaObjective.timeline || undefined
      });
      
      res.status(201).json({
        message: "Projects created successfully with AI-powered task breakdown and producer assignments",
        ideaObjective,
        projects: result.projects,
        totalProjects: result.projects.length,
        orchestrationMessage: result.message
      });
      
    } catch (error) {
      console.error("Error creating projects from idea:", error);
      res.status(500).json({ 
        message: "Failed to create projects from idea",
        error: (error as any).message 
      });
    }
  });

  app.post('/api/ai/assess-idea', async (req, res) => {
    try {
      const { title, description, targetAudience, budget, type, expectedOutcome } = req.body;
      
      if (!title || !description) {
        return res.status(400).json({ message: "Title and description are required" });
      }
      
      const assessment = await assessIdeaQuality(
        title, 
        description, 
        targetAudience, 
        budget, 
        type || "idea",
        expectedOutcome
      );
      res.json(assessment);
    } catch (error) {
      console.error("Error assessing idea:", error);
      res.status(500).json({ message: "Failed to assess idea quality" });
    }
  });

  // Assessment analytics endpoint for monitoring algorithm performance
  app.get('/api/assessment/analytics', requireAuth, async (req: any, res) => {
    try {
      const { assessmentAnalytics } = await import('./services/assessment-analytics');
      const insights = assessmentAnalytics.getPerformanceInsights();
      const recommendations = assessmentAnalytics.getImprovementRecommendations();
      
      res.json({
        performance: insights,
        recommendations,
        lastUpdated: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error fetching assessment analytics:', error);
      res.status(500).json({ error: 'Failed to fetch analytics' });
    }
  });

  // Assessment feedback endpoint for user input on assessment quality
  app.post('/api/assessment/:id/feedback', async (req, res) => {
    try {
      const { assessmentAnalytics } = await import('./services/assessment-analytics');
      const assessmentId = req.params.id;
      const { accuracy, relevance, completeness, comments } = req.body;
      
      if (!accuracy || accuracy < 1 || accuracy > 5) {
        return res.status(400).json({ message: 'Accuracy rating must be between 1 and 5' });
      }
      
      assessmentAnalytics.recordFeedback(assessmentId, {
        accuracy: Number(accuracy),
        relevance: Number(relevance) || 3,
        completeness: Number(completeness) || 3,
        comments: comments || ''
      });
      
      res.json({ success: true, message: 'Feedback recorded successfully' });
    } catch (error) {
      console.error('Error recording assessment feedback:', error);
      res.status(500).json({ error: 'Failed to record feedback' });
    }
  });

  // AI Producer Skill Assessment route (no auth required for onboarding)
  app.post('/api/ai/assess-producer-skills', async (req, res) => {
    try {
      const { experienceDescription, workSamples, preferredSkillCategories, creativeSpecialization } = req.body;
      
      // Enhanced validation with better error messages
      if (!experienceDescription || experienceDescription.trim().length < 10) {
        return res.status(400).json({ 
          message: "Experience description is required and must be at least 10 characters long" 
        });
      }
      
      if (!creativeSpecialization || creativeSpecialization.trim() === "") {
        return res.status(400).json({ 
          message: "Creative specialization is required" 
        });
      }
      
      console.log("Processing assessment for specialization:", creativeSpecialization);
      
      const assessment = await assessProducerSkills(
        experienceDescription.trim(),
        workSamples || [],
        preferredSkillCategories || [],
        creativeSpecialization.trim()
      );
      
      // Ensure we always return a valid assessment structure
      const validatedAssessment = {
        overallScore: assessment.overallScore || 5,
        skillScores: assessment.skillScores || {},
        recommendedTier: assessment.recommendedTier || 3,
        recommendedCategories: assessment.recommendedCategories || [creativeSpecialization],
        feedback: assessment.feedback || "Assessment completed successfully",
        nextSteps: assessment.nextSteps || []
      };
      
      res.json(validatedAssessment);
    } catch (error: any) {
      console.error("Error assessing producer skills:", error);
      
      // Return a more informative error response
      res.status(500).json({ 
        message: "Failed to assess producer skills",
        details: error.message,
        suggestion: "Please try again. If the issue persists, try simplifying your description or removing social media links temporarily."
      });
    }
  });

  // Store producer skill assessment results
  app.post('/api/producer-skill-assessments', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const validatedData = insertProducerSkillAssessmentSchema.parse({
        ...req.body,
        producerId: userId,
      });
      
      const assessment = await storage.createProducerSkillAssessment(validatedData);
      res.status(201).json(assessment);
    } catch (error) {
      console.error("Error creating producer skill assessment:", error);
      res.status(500).json({ message: "Failed to create skill assessment" });
    }
  });

  // Get producer skill assessments
  app.get('/api/producer-skill-assessments', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const assessments = await storage.getProducerSkillAssessments(userId);
      res.json(assessments);
    } catch (error) {
      console.error("Error fetching producer skill assessments:", error);
      res.status(500).json({ message: "Failed to fetch skill assessments" });
    }
  });

  // Enhanced producer assessment during onboarding with creative specialization
  app.post('/api/producer/assess-skills', async (req, res) => {
    try {
      const { producerId, specialization, workSamples, experience } = req.body;
      
      if (!producerId || !specialization || !workSamples) {
        return res.status(400).json({ 
          message: "Producer ID, specialization, and work samples are required" 
        });
      }

      // Create enhanced skill assessment
      const assessment = await producerAssessmentService.createSkillAssessment(
        producerId,
        specialization,
        workSamples,
        experience
      );

      res.json({
        success: true,
        assessment,
        message: "Skill assessment completed successfully"
      });
    } catch (error) {
      console.error("Error in enhanced producer assessment:", error);
      res.status(500).json({ message: "Failed to complete skill assessment" });
    }
  });

  // Get producer assessment data for dashboard
  app.get('/api/producer/assessment/:userId', requireAuth, async (req, res) => {
    try {
      const { userId } = req.params;
      const assessmentData = await storage.getProducerSkillAssessments(userId);
      
      if (!assessmentData) {
        return res.status(404).json({ message: "Assessment data not found" });
      }

      res.json(assessmentData);
    } catch (error) {
      console.error("Error fetching producer assessment:", error);
      res.status(500).json({ message: "Failed to fetch assessment data" });
    }
  });

  // Update producer performance metrics after task completion
  app.post('/api/producer/update-performance', requireAuth, async (req: any, res) => {
    try {
      const { taskId, rating, onTime, hadRevisions } = req.body;
      const producerId = req.session.userId;

      if (!taskId || rating === undefined) {
        return res.status(400).json({ message: "Task ID and rating are required" });
      }

      await producerAssessmentService.updatePerformanceMetrics(
        producerId,
        taskId,
        rating,
        onTime || false,
        hadRevisions || false
      );

      res.json({
        success: true,
        message: "Performance metrics updated successfully"
      });
    } catch (error) {
      console.error("Error updating performance metrics:", error);
      res.status(500).json({ message: "Failed to update performance metrics" });
    }
  });

  // Get best producer match for a task
  app.post('/api/producer/find-best-match', requireAuth, async (req, res) => {
    try {
      const { requiredType, requiredSkills, taskComplexity } = req.body;

      if (!requiredType || !requiredSkills) {
        return res.status(400).json({ 
          message: "Required type and skills are necessary" 
        });
      }

      const bestMatch = await producerAssessmentService.findBestMatchForTask({
        producerType: requiredType,
        requiredSkills,
        complexity: taskComplexity || "medium"
      });

      res.json({
        success: true,
        producer: bestMatch,
        message: bestMatch ? "Best match found" : "No suitable producer available"
      });
    } catch (error) {
      console.error("Error finding best producer match:", error);
      res.status(500).json({ message: "Failed to find producer match" });
    }
  });

  // Anonymous idea/objective submission endpoint (no auth required)
  app.post('/api/anonymous/submit', async (req, res) => {
    try {
      const { title, description, type, email, targetAudience, budget, expectedOutcome, assessment } = req.body;
      
      if (!title || !description || !type || !email || !assessment) {
        return res.status(400).json({ message: "Title, description, type, email, and assessment are required" });
      }
      
      // Create anonymous idea/objective with assessment data
      const ideaObjective = await storage.createIdeaObjective({
        title,
        description,
        type: type as "idea" | "objective",
        submitterEmail: email,
        isAnonymous: true,
        targetAudience,
        budget,
        expectedOutcomes: expectedOutcome ? [expectedOutcome] : undefined,
        // Store AI assessment results
        qualityScore: assessment.qualityScore,
        feasibilityScore: assessment.feasibilityScore,
        innovationScore: assessment.innovationScore,
        marketPotential: assessment.marketPotential,
        overallScore: assessment.overallScore,
        aiAssessment: assessment.feedback,
        recommendations: assessment.recommendations,
        risks: assessment.risks,
        nextSteps: assessment.nextSteps,
      });

      // Track anonymous submission
      await storage.createAnonymousSubmission(email, ideaObjective.id);
      
      res.status(201).json({ 
        ideaObjective,
        message: "Idea submitted successfully! Please create an account to track progress and access project boards.",
        requiresAccount: true,
        submitterEmail: email,
      });
    } catch (error) {
      console.error("Error submitting anonymous idea/objective:", error);
      res.status(500).json({ message: "Failed to submit idea/objective" });
    }
  });

  // Stakeholder-specific submission endpoint with automatic project phase organization
  app.post('/api/stakeholder/submit', requireAuth, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub || (req as any).session?.userId;
      const user = await storage.getUser(userId);
      
      // Ensure only stakeholders can submit ideas/objectives
      if (!userId || user?.role !== 'stakeholder') {
        return res.status(403).json({ message: "Only stakeholders can submit ideas and objectives" });
      }
      
      const { title, description, type, assessment, targetAudience, budget, expectedOutcome } = req.body;
      
      if (!title || !description || !type) {
        return res.status(400).json({ message: "Missing required fields" });
      }
      
      // Use the orchestration service to create the complete workflow
      const workflowResult = await projectOrchestrationService.submitIdeaAndCreateProjectFlow({
        title,
        description,
        type: type as "idea" | "objective",
        submittedById: userId,
        targetAudience,
        budget,
        expectedOutcomes: expectedOutcome ? [expectedOutcome] : undefined,
        aiAssessment: assessment,
      });
      
      // Ensure user profile exists after first idea submission
      await storage.ensureUserProfile(userId);
      
      res.json({ 
        ideaObjective: workflowResult.ideaObjective,
        message: "Successfully submitted and created complete 5-stage project workflow",
        projectsCreated: workflowResult.projects.length,
        totalCheckpoints: workflowResult.totalCheckpoints,
        totalTasks: workflowResult.totalTasks,
      });
    } catch (error) {
      console.error("Error submitting stakeholder idea/objective:", error);
      res.status(500).json({ message: "Failed to submit idea/objective" });
    }
  });

  app.post('/api/ai/generate-brief', requireAuth, async (req, res) => {
    try {
      const { title, description, objectives, targetAudience, budget, timeline } = req.body;
      
      if (!title || !description || !objectives) {
        return res.status(400).json({ message: "Title, description, and objectives are required" });
      }
      
      const brief = await generateProjectBrief(title, description, objectives, targetAudience, budget, timeline);
      res.json(brief);
    } catch (error) {
      console.error("Error generating brief:", error);
      res.status(500).json({ message: "Failed to generate project brief" });
    }
  });

  app.post('/api/ai/suggest-tasks', requireAuth, async (req: any, res) => {
    try {
      const { projectTitle, projectDescription, phase, userRole } = req.body;
      
      if (!projectTitle || !projectDescription || !phase || !userRole) {
        return res.status(400).json({ message: "All fields are required" });
      }
      
      const tasks = await generateTaskSuggestions(projectTitle, projectDescription, phase, userRole);
      res.json({ tasks });
    } catch (error) {
      console.error("Error generating task suggestions:", error);
      res.status(500).json({ message: "Failed to generate task suggestions" });
    }
  });

  // Enhanced task routes for comprehensive workflow
  app.get('/api/projects/:id/stages', requireAuth, async (req, res) => {
    try {
      // Get checkpoints for the project (stages)
      const stages = await storage.getCheckpoints(parseInt(req.params.id));
      res.json(stages);
    } catch (error) {
      console.error("Error fetching project stages:", error);
      res.status(500).json({ message: "Failed to fetch project stages" });
    }
  });

  app.get('/api/projects/:id/objectives', requireAuth, async (req, res) => {
    try {
      // Get the project to find its idea objective
      const project = await storage.getProject(parseInt(req.params.id));
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      const ideaObjective = await storage.getIdeaObjective(project.ideaObjectiveId);
      res.json(ideaObjective);
    } catch (error) {
      console.error("Error fetching project objectives:", error);
      res.status(500).json({ message: "Failed to fetch project objectives" });
    }
  });

  app.get('/api/projects/:id/enhanced-tasks', requireAuth, async (req, res) => {
    try {
      const projectId = parseInt(req.params.id);
      // Get all tasks for the project with checkpoint and assignee details
      const tasks = await storage.getTasksByProject(projectId);
      
      // Enhance tasks with additional information
      const enhancedTasks = await Promise.all(tasks.map(async (task) => {
        const checkpoint = task.checkpointId ? await storage.getCheckpoint(task.checkpointId) : null;
        const assignee = task.assignedTo ? await storage.getUser(task.assignedTo) : null;
        
        return {
          ...task,
          checkpoint,
          assignee,
        };
      }));
      
      res.json(enhancedTasks);
    } catch (error) {
      console.error("Error fetching enhanced tasks:", error);
      res.status(500).json({ message: "Failed to fetch enhanced tasks" });
    }
  });

  // Project Board endpoints for real-time workflow viewing
  app.get('/api/project-board/idea-objective/:id', requireAuth, async (req, res) => {
    try {
      const ideaObjectiveId = parseInt(req.params.id);
      // Get the project board view data
      const ideaObjective = await storage.getIdeaObjective(ideaObjectiveId);
      if (!ideaObjective) {
        return res.status(404).json({ message: "Idea/Objective not found" });
      }

      const projects = await storage.getProjectsByIdeaObjective(ideaObjectiveId);
      const projectsWithDetails = [];

      for (const project of projects) {
        const checkpoints = await storage.getCheckpointsByProject(project.id);
        const tasks = await storage.getTasksByProject(project.id);
        const tags = await storage.getProjectTags(project.id);

        projectsWithDetails.push({
          ...project,
          checkpoints: checkpoints.map(cp => ({
            ...cp,
            tasks: tasks.filter(t => t.checkpointId === cp.id),
          })),
          tags,
          taskCount: tasks.length,
          completedTaskCount: tasks.filter(t => t.status === "completed").length,
        });
      }

      const boardData = {
        ideaObjective,
        projects: projectsWithDetails,
        overallProgress: ideaObjective.overallScore || 0,
        currentStage: ideaObjective.currentStage || 1,
      };
      res.json(boardData);
    } catch (error) {
      console.error("Error fetching project board view:", error);
      res.status(500).json({ message: "Failed to fetch project board view" });
    }
  });

  // Get all idea objectives for a user
  app.get('/api/idea-objectives', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const user = await storage.getUser(userId);
      
      let ideaObjectives;
      if (user?.role === 'stakeholder') {
        // Stakeholders see only their own submissions
        ideaObjectives = await storage.getIdeaObjectives();
        // Filter by submitter for stakeholders
        ideaObjectives = ideaObjectives.filter(idea => idea.submittedById === userId);
      } else {
        // Other roles see all idea objectives
        ideaObjectives = await storage.getIdeaObjectives();
      }
      
      res.json(ideaObjectives);
    } catch (error) {
      console.error("Error fetching idea objectives:", error);
      res.status(500).json({ message: "Failed to fetch idea objectives" });
    }
  });

  // My Ideas endpoint for stakeholder dashboard
  app.get('/api/ideas/my-ideas', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'stakeholder') {
        return res.status(403).json({ message: "Access denied. Stakeholder role required." });
      }
      
      // Get stakeholder's ideas with project information
      const ideaObjectives = await storage.getIdeaObjectives();
      const userIdeas = ideaObjectives.filter(idea => idea.submittedById === userId);
      
      // Enhance with project data
      const ideasWithProjects = await Promise.all(
        userIdeas.map(async (idea) => {
          const projects = await storage.getProjectsByIdeaObjective(idea.id);
          const totalTasks = projects.reduce((sum, project) => {
            return sum + (project.totalTasks || 0);
          }, 0);
          
          return {
            ...idea,
            projects,
            projectCount: projects.length,
            totalTasks,
            overallProgress: idea.currentStage ? (idea.currentStage / 5) * 100 : 0
          };
        })
      );
      
      res.json(ideasWithProjects);
    } catch (error) {
      console.error("Error fetching my ideas:", error);
      res.status(500).json({ message: "Failed to fetch your ideas" });
    }
  });

  // Update task status with progress rollup
  app.patch('/api/tasks/:id/status', requireAuth, async (req: any, res) => {
    try {
      const taskId = parseInt(req.params.id);
      const { status } = req.body;
      
      if (!status || !['pending', 'in_progress', 'completed', 'blocked'].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      
      // Update task status
      await storage.updateTask(taskId, { status });
      
      // Roll up progress through the hierarchy
      const task = await storage.getTask(taskId);
      if (task) {
        // Update checkpoint progress
        const checkpointProgress = await storage.calculateCheckpointProgress(task.checkpointId);
        await storage.updateCheckpoint(task.checkpointId, {
          status: checkpointProgress === 100 ? "completed" : checkpointProgress > 0 ? "in_progress" : "pending",
        });

        // Update project progress
        const projectProgress = await storage.calculateProjectProgress(task.projectId);
        await storage.updateProject(task.projectId, {
          status: projectProgress === 100 ? "completed" : projectProgress > 0 ? "in_progress" : "not_started",
        });

        // Update idea objective progress
        const project = await storage.getProject(task.projectId);
        if (project) {
          const ideaProgress = await storage.calculateIdeaObjectiveProgress(project.ideaObjectiveId);
          const currentStage = Math.ceil((ideaProgress / 100) * 5) || 1;
          await storage.updateIdeaObjective(project.ideaObjectiveId, {
            currentStage,
            status: ideaProgress === 100 ? "completed" : "in_development",
          });
        }
      }
      
      res.json({ message: "Task status updated and progress rolled up successfully" });
    } catch (error) {
      console.error("Error updating task status:", error);
      res.status(500).json({ message: "Failed to update task status" });
    }
  });

  // HR Performance System endpoints
  
  // Submit feedback report for a checkpoint
  app.post('/api/feedback-report', requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const user = await storage.getUser(userId);
      
      // Only directors, PMs, and HR can submit feedback
      if (!user || !user.role || !['director', 'project_manager', 'hr'].includes(user.role)) {
        return res.status(403).json({ message: "Unauthorized to submit feedback" });
      }
      
      const validated = insertFeedbackReportSchema.parse({
        ...req.body,
        reviewerId: userId,
      });
      
      // Create the feedback report
      const report = await storage.createFeedbackReport(validated);
      
      // Check if all feedback is complete for this checkpoint
      const feedbackComplete = await storage.checkCheckpointFeedbackComplete(validated.checkpointId);
      
      if (feedbackComplete) {
        // Get all producers who received feedback for this checkpoint
        const checkpointFeedbacks = await storage.getFeedbackReportsByCheckpoint(validated.checkpointId);
        const producerIds = Array.from(new Set(checkpointFeedbacks.map(f => f.revieweeId)));
        
        // Update producer levels for all reviewed producers
        for (const producerId of producerIds) {
          await storage.calculateAndUpdateProducerLevel(producerId);
        }
        
        // Update checkpoint status if all feedback is complete
        const checkpoint = await storage.getCheckpoint(validated.checkpointId);
        if (checkpoint?.completionPercentage === 100 && checkpoint.status !== 'completed') {
          await storage.updateCheckpoint(validated.checkpointId, {
            status: 'completed',
          });
        }
      }
      
      res.json({ 
        report,
        feedbackComplete,
        message: "Feedback submitted successfully" 
      });
    } catch (error) {
      console.error("Error submitting feedback:", error);
      res.status(500).json({ message: "Failed to submit feedback" });
    }
  });
  
  // Get user performance data
  app.get('/api/user-performance/:userId', requireAuth, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const requestingUserId = req.session.userId;
      const requestingUser = await storage.getUser(requestingUserId);
      
      // Users can view their own performance, or HR/Directors can view anyone's
      if (userId !== requestingUserId && 
          (!requestingUser || !requestingUser.role || !['hr', 'director'].includes(requestingUser.role))) {
        return res.status(403).json({ message: "Unauthorized to view this performance data" });
      }
      
      const performance = await storage.getUserPerformance(userId);
      const recentFeedback = await storage.getFeedbackReportsByReviewee(userId);
      
      res.json({
        ...performance,
        recentFeedback: recentFeedback.slice(0, 10), // Last 10 feedback reports
      });
    } catch (error) {
      console.error("Error fetching user performance:", error);
      res.status(500).json({ message: "Failed to fetch user performance" });
    }
  });
  
  // Get all feedback for a checkpoint
  app.get('/api/checkpoint-feedback/:checkpointId', requireAuth, async (req: any, res) => {
    try {
      const checkpointId = parseInt(req.params.checkpointId);
      const userId = req.session.userId;
      const user = await storage.getUser(userId);
      
      // Check if user has access to this checkpoint
      const checkpoint = await storage.getCheckpoint(checkpointId);
      if (!checkpoint) {
        return res.status(404).json({ message: "Checkpoint not found" });
      }
      
      const project = await storage.getProject(checkpoint.projectId);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      
      // Check if user is tagged to this project or is HR
      const projectTags = await storage.getProjectTags(project.id);
      const isTagged = projectTags.some(tag => tag.userId === userId);
      const isHR = user?.role === 'hr';
      
      if (!isTagged && !isHR) {
        return res.status(403).json({ message: "Unauthorized to view checkpoint feedback" });
      }
      
      const feedbackReports = await storage.getFeedbackReportsByCheckpoint(checkpointId);
      const producersNeeding = await storage.getProducersNeedingFeedback(checkpointId);
      
      res.json({
        feedbackReports,
        producersNeedingFeedback: producersNeeding,
        feedbackComplete: producersNeeding.length === 0,
      });
    } catch (error) {
      console.error("Error fetching checkpoint feedback:", error);
      res.status(500).json({ message: "Failed to fetch checkpoint feedback" });
    }
  });
  
  // Manual override of producer tier (HR only)
  app.patch('/api/producer-level/:userId', requireAuth, async (req: any, res) => {
    try {
      const requestingUserId = req.session.userId;
      const requestingUser = await storage.getUser(requestingUserId);
      
      // Only HR can manually update producer levels
      if (!requestingUser || requestingUser.role !== 'hr') {
        return res.status(403).json({ message: "Only HR can update producer levels" });
      }
      
      const { userId } = req.params;
      const { tier } = req.body;
      
      if (!tier || !['1', '2', '3', '4', '5'].includes(tier)) {
        return res.status(400).json({ message: "Invalid tier value" });
      }
      
      await storage.updateProducerLevel(userId, { tier });
      
      res.json({ 
        message: "Producer level updated successfully",
        userId,
        newTier: tier,
      });
    } catch (error) {
      console.error("Error updating producer level:", error);
      res.status(500).json({ message: "Failed to update producer level" });
    }
  });
  
  // Get producers needing feedback for a checkpoint
  app.get('/api/checkpoint/:checkpointId/feedback-needed', requireAuth, async (req: any, res) => {
    try {
      const checkpointId = parseInt(req.params.checkpointId);
      const userId = req.session.userId;
      const user = await storage.getUser(userId);
      
      // Only directors, PMs, and HR can see who needs feedback
      if (!user || !user.role || !['director', 'project_manager', 'hr'].includes(user.role)) {
        return res.status(403).json({ message: "Unauthorized to view feedback requirements" });
      }
      
      const producersNeeding = await storage.getProducersNeedingFeedback(checkpointId);
      
      // Get user details for each producer
      const producerDetails = await Promise.all(
        producersNeeding.map(async (producerId) => {
          const producer = await storage.getUser(producerId);
          const performance = await storage.getUserPerformance(producerId);
          return {
            ...producer,
            currentTier: performance.tier,
          };
        })
      );
      
      res.json({
        checkpointId,
        producersNeedingFeedback: producerDetails,
        totalNeeded: producerDetails.length,
      });
    } catch (error) {
      console.error("Error fetching feedback requirements:", error);
      res.status(500).json({ message: "Failed to fetch feedback requirements" });
    }
  });

  const httpServer = createServer(app);

  // Setup WebSocket server for real-time notifications
  const wss = new WebSocketServer({ 
    server: httpServer, 
    path: '/ws',
    verifyClient: (info) => {
      // Basic verification - in production, validate auth token
      return true;
    }
  });

  wss.on('connection', (ws, req) => {
    console.log('WebSocket connection established');
    
    // Extract user ID from session or token
    // For now, using a simple approach - in production, verify JWT or session
    let userId: number | null = null;

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        if (data.type === 'auth' && data.userId) {
          userId = parseInt(data.userId);
          notificationService.addConnection(userId, ws);
          ws.send(JSON.stringify({
            type: 'auth_success',
            message: 'Connected to notification service'
          }));
        }
      } catch (error) {
        console.error('WebSocket message parsing error:', error);
      }
    });

    ws.on('close', () => {
      if (userId) {
        notificationService.removeConnection(userId, ws);
      }
      console.log('WebSocket connection closed');
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });

  return httpServer;
}
