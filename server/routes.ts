import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage-v2";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { 
  insertProjectSchema, 
  insertTaskSchema, 
  insertCommentSchema, 
  insertOnboardingProgressSchema,
  insertNotificationSchema 
} from "@shared/schema";
import { assessIdeaQuality, generateProjectBrief, generateTaskSuggestions } from "./services/openai";
import { createProjectWithWorkflow } from "./services/projectCreation";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // User routes
  app.get('/api/users/:id', isAuthenticated, async (req, res) => {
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

  app.patch('/api/users/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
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
  app.get('/api/projects', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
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

  app.get('/api/projects/:id', isAuthenticated, async (req, res) => {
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
  app.get('/api/projects/:id/workflow', isAuthenticated, async (req, res) => {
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

  app.post('/api/projects', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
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

  app.patch('/api/projects/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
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

  app.delete('/api/projects/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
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
  app.get('/api/tasks', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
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

  app.get('/api/tasks/:id', isAuthenticated, async (req, res) => {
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

  app.post('/api/tasks', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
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

  app.patch('/api/tasks/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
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

  app.delete('/api/tasks/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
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
  app.get('/api/comments', isAuthenticated, async (req, res) => {
    try {
      const { projectId, taskId } = req.query;
      const comments = await storage.getComments(
        projectId ? parseInt(projectId as string) : undefined,
        taskId ? parseInt(taskId as string) : undefined
      );
      res.json(comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ message: "Failed to fetch comments" });
    }
  });

  app.post('/api/comments', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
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
  app.get('/api/onboarding/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const targetUserId = req.params.userId;
      
      // Users can only view their own onboarding progress
      if (userId !== targetUserId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const progress = await storage.getOnboardingProgress(targetUserId);
      res.json(progress);
    } catch (error) {
      console.error("Error fetching onboarding progress:", error);
      res.status(500).json({ message: "Failed to fetch onboarding progress" });
    }
  });

  app.post('/api/onboarding', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertOnboardingProgressSchema.parse({
        ...req.body,
        userId
      });
      
      const progress = await storage.createOnboardingProgress(validatedData);
      res.status(201).json(progress);
    } catch (error) {
      console.error("Error creating onboarding progress:", error);
      res.status(500).json({ message: "Failed to create onboarding progress" });
    }
  });

  app.patch('/api/onboarding/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const progressId = parseInt(req.params.id);
      
      const progress = await storage.updateOnboardingProgress(progressId, req.body);
      res.json(progress);
    } catch (error) {
      console.error("Error updating onboarding progress:", error);
      res.status(500).json({ message: "Failed to update onboarding progress" });
    }
  });

  // Notification routes
  app.get('/api/notifications', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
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

  app.patch('/api/notifications/:id/read', isAuthenticated, async (req: any, res) => {
    try {
      const notificationId = parseInt(req.params.id);
      await storage.markNotificationAsRead(notificationId);
      res.status(204).send();
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ message: "Failed to mark notification as read" });
    }
  });

  app.patch('/api/notifications/read-all', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      await storage.markAllNotificationsAsRead(userId);
      res.status(204).send();
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      res.status(500).json({ message: "Failed to mark all notifications as read" });
    }
  });

  // Dashboard routes
  app.get('/api/dashboard/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getUserStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // AI routes
  app.post('/api/ai/assess-idea', isAuthenticated, async (req, res) => {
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

  // Stakeholder-specific submission endpoint with automatic project phase organization
  app.post('/api/stakeholder/submit', isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      const user = await storage.getUser(userId);
      
      // Ensure only stakeholders can submit ideas/objectives
      if (!userId || user?.role !== 'stakeholder') {
        return res.status(403).json({ message: "Only stakeholders can submit ideas and objectives" });
      }
      
      const { title, description, type, assessment, targetAudience, budget, expectedOutcome } = req.body;
      
      if (!title || !description || !type) {
        return res.status(400).json({ message: "Missing required fields" });
      }
      
      // Create project with automatic phase categorization
      // Create idea objective first, then project based on it
      const ideaObjectiveData = {
        title,
        description,
        type: type as "idea" | "objective",
        submittedById: userId,
        status: "submitted" as const,
        targetAudience,
        budget,
        expectedOutcomes: expectedOutcome ? [expectedOutcome] : null,
        aiAssessment: assessment ? JSON.stringify(assessment) : null,
        qualityScore: assessment?.overallScore || 5,
      };
      
      const ideaObjective = await storage.createIdeaObjective(ideaObjectiveData);
      
      // Create project phase based on the idea objective
      const projectData = {
        ideaObjectiveId: ideaObjective.id,
        phaseNumber: 1,
        phaseTitle: `${title} - Phase 1`,
        stage: "idea_inception" as const,
        description: description,
        status: "not_started" as const
      };
      
      const project = await storage.createProject(projectData);
      
      // Create automatic tasks based on phase breakdown
      if (assessment?.phaseBreakdown) {
        const phaseTasks = assessment.phaseBreakdown[assessment.suggestedPhase] || [];
        
        // Create tasks with proper checkpoint assignment
        // First create a default checkpoint for this project
        const checkpoint = await storage.createCheckpoint({
          projectId: project.id,
          title: "Initial Tasks",
          description: "Initial tasks for this project phase",
          order: 1
        });

        for (const taskTitle of phaseTasks) {
          await storage.createTask({
            title: taskTitle,
            description: `Generated task for project phase`,
            projectId: project.id,
            checkpointId: checkpoint.id,
            status: "pending",
            priority: "medium",
            assignedBy: userId
          });
        }
      }
      
      res.json({ 
        project, 
        message: "Successfully submitted and organized into project phases",
        phase: assessment?.suggestedPhase || "design",
        tasksCreated: assessment?.phaseBreakdown?.[assessment.suggestedPhase]?.length || 0
      });
    } catch (error) {
      console.error("Error submitting stakeholder idea/objective:", error);
      res.status(500).json({ message: "Failed to submit idea/objective" });
    }
  });

  app.post('/api/ai/generate-brief', isAuthenticated, async (req, res) => {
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

  app.post('/api/ai/suggest-tasks', isAuthenticated, async (req: any, res) => {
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
  app.get('/api/projects/:id/stages', isAuthenticated, async (req, res) => {
    try {
      const stages = await storage.getProjectStages(parseInt(req.params.id));
      res.json(stages);
    } catch (error) {
      console.error("Error fetching project stages:", error);
      res.status(500).json({ message: "Failed to fetch project stages" });
    }
  });

  app.get('/api/projects/:id/objectives', isAuthenticated, async (req, res) => {
    try {
      const objectives = await storage.getObjectives(parseInt(req.params.id));
      res.json(objectives);
    } catch (error) {
      console.error("Error fetching project objectives:", error);
      res.status(500).json({ message: "Failed to fetch project objectives" });
    }
  });

  app.get('/api/projects/:id/enhanced-tasks', isAuthenticated, async (req, res) => {
    try {
      const { stageId } = req.query;
      const tasks = await storage.getEnhancedTasks(
        parseInt(req.params.id),
        stageId ? parseInt(stageId as string) : undefined
      );
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching enhanced tasks:", error);
      res.status(500).json({ message: "Failed to fetch enhanced tasks" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
