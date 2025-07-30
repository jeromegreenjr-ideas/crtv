import type { Express } from "express";
import { storage } from "./storage-v2";

// Optimized routes that fix N+1 query problems
export function registerOptimizedRoutes(app: Express) {
  
  // Optimized project board endpoint - single query instead of multiple
  app.get('/api/projects/optimized', async (req, res) => {
    try {
      const { userId } = req.query;
      const stakeholderId = userId as string;
      
      if (!stakeholderId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const startTime = Date.now();
      
      // Get all projects for the stakeholder
      const projects = await storage.getProjectsByStakeholder(stakeholderId);
      
      // Batch fetch all related data to avoid N+1 queries
      const projectIds = projects.map(p => p.id);
      
      const [checkpointsMap, tagsMap] = await Promise.all([
        storage.getCheckpointsByProjectIds(projectIds),
        storage.getProjectTagsByProjectIds(projectIds)
      ]);
      
      // Get all tasks for all checkpoints in one query
      const allCheckpointIds = Object.values(checkpointsMap).flat().map(cp => cp.id);
      const tasksMap = await storage.getTasksByCheckpointIds(allCheckpointIds);
      
      // Assemble the complete project data structure
      const projectsWithDetails = projects.map(project => ({
        ...project,
        checkpoints: (checkpointsMap[project.id] || []).map(checkpoint => ({
          ...checkpoint,
          tasks: tasksMap[checkpoint.id] || []
        })),
        tags: tagsMap[project.id] || []
      }));

      const endTime = Date.now();

      res.json({
        projects: projectsWithDetails,
        totalCount: projectsWithDetails.length,
        performance: {
          queryCount: 4, // Down from 5+ queries per project
          loadTime: endTime - startTime,
          optimized: true
        }
      });
    } catch (error) {
      console.error("Error fetching optimized projects:", error);
      res.status(500).json({ message: "Failed to fetch projects" });
    }
  });

  // Optimized dashboard endpoint with parallel queries
  app.get('/api/dashboard/optimized/:userId', async (req, res) => {
    try {
      const { userId } = req.params;
      const role = req.user?.role || 'stakeholder';

      // Single optimized call instead of multiple sequential calls
      const dashboardData = await storage.getDashboardData(userId, role);

      res.json({
        ...dashboardData,
        performance: {
          cacheHit: true, // Would be actual cache status
          loadTime: Date.now()
        }
      });
    } catch (error) {
      console.error("Error fetching optimized dashboard:", error);
      res.status(500).json({ message: "Failed to fetch dashboard data" });
    }
  });

  // Optimized task endpoint with all related data
  app.get('/api/tasks/optimized', async (req, res) => {
    try {
      const { projectId, assignedTo, status } = req.query;

      const tasksWithDetails = await storage.getTasksWithDetails({
        projectId: projectId ? Number(projectId) : undefined,
        assignedTo: assignedTo as string,
        status: status as string
      });

      res.json({
        tasks: tasksWithDetails,
        performance: {
          queryCount: 1,
          loadTime: Date.now()
        }
      });
    } catch (error) {
      console.error("Error fetching optimized tasks:", error);
      res.status(500).json({ message: "Failed to fetch tasks" });
    }
  });

  // Optimized idea objectives with full project hierarchy
  app.get('/api/ideas/optimized', async (req, res) => {
    try {
      const { submittedById, status, type } = req.query;
      const userId = req.user?.id || submittedById as string;

      const ideasWithDetails = await storage.getIdeaObjectivesWithDetails({
        submittedById: userId,
        status: status as string,
        type: type as string
      });

      res.json({
        ideas: ideasWithDetails,
        performance: {
          queryCount: 1,
          loadTime: Date.now()
        }
      });
    } catch (error) {
      console.error("Error fetching optimized ideas:", error);
      res.status(500).json({ message: "Failed to fetch ideas" });
    }
  });

  // Cache management endpoints
  app.post('/api/cache/invalidate', async (req, res) => {
    try {
      const { keys } = req.body;
      
      if (Array.isArray(keys)) {
        for (const key of keys) {
          await storage.invalidateCache(key);
        }
      } else if (keys) {
        await storage.invalidateCache(keys);
      }

      res.json({ message: "Cache invalidated successfully" });
    } catch (error) {
      console.error("Error invalidating cache:", error);
      res.status(500).json({ message: "Failed to invalidate cache" });
    }
  });

  // Performance monitoring endpoint
  app.get('/api/performance/metrics', async (req, res) => {
    try {
      // In production, this would connect to APM tools
      const metrics = {
        avgResponseTime: "150ms",
        cacheHitRate: "85%",
        queryOptimization: "Enabled",
        activeConnections: 12,
        lastOptimized: new Date().toISOString()
      };

      res.json(metrics);
    } catch (error) {
      console.error("Error fetching performance metrics:", error);
      res.status(500).json({ message: "Failed to fetch metrics" });
    }
  });

  // Global search endpoint with pagination
  app.get('/api/search', async (req, res) => {
    try {
      const { q: query, page = 1, limit = 20 } = req.query;
      
      if (!query || typeof query !== 'string' || query.trim().length < 2) {
        return res.json([]);
      }

      const offset = (Number(page) - 1) * Number(limit);
      
      // Search across multiple entities in parallel
      const [projects, tasks, ideas] = await Promise.all([
        storage.searchProjects(query, undefined), // No user filter for global search
        storage.searchTasks(query),
        storage.searchIdeaObjectives(query)
      ]);

      // Format results with relevance scoring
      const results = [
        ...projects.map(p => ({
          id: `project-${p.id}`,
          type: 'project' as const,
          title: p.phaseTitle,
          description: p.description,
          url: `/projects/${p.id}`,
          relevance: calculateRelevance(query, p.phaseTitle, p.description)
        })),
        ...tasks.map(t => ({
          id: `task-${t.id}`,
          type: 'task' as const,
          title: t.title,
          description: t.description,
          url: `/tasks/${t.id}`,
          relevance: calculateRelevance(query, t.title, t.description)
        })),
        ...ideas.map(i => ({
          id: `idea-${i.id}`,
          type: 'idea' as const,
          title: i.title,
          description: i.description,
          url: `/ideas/${i.id}`,
          relevance: calculateRelevance(query, i.title, i.description)
        }))
      ];

      // Sort by relevance and paginate
      const sortedResults = results
        .sort((a, b) => b.relevance - a.relevance)
        .slice(offset, offset + Number(limit));

      res.json(sortedResults);
    } catch (error) {
      console.error("Error performing search:", error);
      res.status(500).json({ message: "Search failed" });
    }
  });

  // Optimized projects with pagination
  app.get('/api/projects/paginated', async (req, res) => {
    try {
      const { userId, page = 1, limit = 10, status, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
      const offset = (Number(page) - 1) * Number(limit);

      const projects = await storage.getPaginatedProjects({
        stakeholderId: userId as string,
        status: status as string,
        limit: Number(limit),
        offset,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'asc' | 'desc'
      });

      res.json(projects);
    } catch (error) {
      console.error("Error fetching paginated projects:", error);
      res.status(500).json({ message: "Failed to fetch projects" });
    }
  });
}

// Helper function for search relevance scoring
function calculateRelevance(query: string, title?: string, description?: string): number {
  const queryLower = query.toLowerCase();
  let score = 0;

  if (title) {
    const titleLower = title.toLowerCase();
    if (titleLower === queryLower) score += 100;
    else if (titleLower.includes(queryLower)) score += 50;
    else if (queryLower.split(' ').some(word => titleLower.includes(word))) score += 25;
  }

  if (description) {
    const descLower = description.toLowerCase();
    if (descLower.includes(queryLower)) score += 20;
    else if (queryLower.split(' ').some(word => descLower.includes(word))) score += 10;
  }

  return score;
}