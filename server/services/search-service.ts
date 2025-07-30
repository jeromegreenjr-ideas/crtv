import { storage } from '../storage-v2';
import type { Project, Task, User, IdeaObjective } from '@shared/schema';

interface SearchResult {
  id: string;
  type: 'project' | 'task' | 'idea' | 'user' | 'checkpoint';
  title: string;
  description: string;
  relevanceScore: number;
  metadata: Record<string, any>;
  url: string;
}

interface SearchOptions {
  query: string;
  types?: string[];
  userId?: number;
  limit?: number;
  offset?: number;
  filters?: {
    role?: string;
    status?: string;
    priority?: string;
    assigneeId?: number;
    projectId?: number;
  };
}

interface SearchResponse {
  results: SearchResult[];
  total: number;
  hasMore: boolean;
  aggregations: {
    byType: Record<string, number>;
    byStatus: Record<string, number>;
  };
}

class SearchService {
  
  async search(options: SearchOptions): Promise<SearchResponse> {
    const {
      query,
      types = ['project', 'task', 'idea', 'user'],
      userId,
      limit = 20,
      offset = 0,
      filters = {}
    } = options;

    const searchTerms = this.preprocessQuery(query);
    const results: SearchResult[] = [];

    // Search across different entity types
    if (types.includes('project')) {
      const projectResults = await this.searchProjects(searchTerms, userId, filters);
      results.push(...projectResults);
    }

    if (types.includes('task')) {
      const taskResults = await this.searchTasks(searchTerms, userId, filters);
      results.push(...taskResults);
    }

    if (types.includes('idea')) {
      const ideaResults = await this.searchIdeas(searchTerms, userId, filters);
      results.push(...ideaResults);
    }

    if (types.includes('user')) {
      const userResults = await this.searchUsers(searchTerms, userId, filters);
      results.push(...userResults);
    }

    // Sort by relevance score
    results.sort((a, b) => b.relevanceScore - a.relevanceScore);

    // Apply pagination
    const paginatedResults = results.slice(offset, offset + limit);

    // Generate aggregations
    const aggregations = this.generateAggregations(results);

    return {
      results: paginatedResults,
      total: results.length,
      hasMore: offset + limit < results.length,
      aggregations,
    };
  }

  private preprocessQuery(query: string): string[] {
    return query
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .filter(term => term.length > 2); // Filter out short terms
  }

  private async searchProjects(searchTerms: string[], userId?: number, filters: any = {}): Promise<SearchResult[]> {
    try {
      const projects = await storage.getProjects(userId);
      const results: SearchResult[] = [];

      for (const project of projects) {
        const relevanceScore = this.calculateProjectRelevance(project, searchTerms);
        
        if (relevanceScore > 0) {
          // Apply filters
          if (filters.status && project.status !== filters.status) continue;

          results.push({
            id: `project_${project.id}`,
            type: 'project',
            title: project.phaseTitle,
            description: project.description || '',
            relevanceScore,
            metadata: {
              status: project.status,
              stage: project.stage,
              progress: project.progress,
            },
            url: `/projects/${project.id}`,
          });
        }
      }

      return results;
    } catch (error) {
      console.error('Error searching projects:', error);
      return [];
    }
  }

  private async searchTasks(searchTerms: string[], userId?: number, filters: any = {}): Promise<SearchResult[]> {
    try {
      const tasks = await storage.getTasks();
      const results: SearchResult[] = [];

      for (const task of tasks) {
        const relevanceScore = this.calculateTaskRelevance(task, searchTerms);
        
        if (relevanceScore > 0) {
          // Apply filters
          if (filters.status && task.status !== filters.status) continue;
          if (filters.priority && task.priority !== filters.priority) continue;
          // Task assignee filtering can be added when schema supports it
          if (filters.projectId && task.projectId !== filters.projectId) continue;

          results.push({
            id: `task_${task.id}`,
            type: 'task',
            title: task.title,
            description: task.description || '',
            relevanceScore,
            metadata: {
              status: task.status,
              priority: task.priority,
              projectId: task.projectId,
              checkpointId: task.checkpointId,
              // assignedProducerId can be added when schema supports it
              dueDate: task.dueDate,
            },
            url: `/tasks/${task.id}`,
          });
        }
      }

      return results;
    } catch (error) {
      console.error('Error searching tasks:', error);
      return [];
    }
  }

  private async searchIdeas(searchTerms: string[], userId?: number, filters: any = {}): Promise<SearchResult[]> {
    try {
      const ideas = await storage.getIdeaObjectives();
      const results: SearchResult[] = [];

      for (const idea of ideas) {
        const relevanceScore = this.calculateIdeaRelevance(idea, searchTerms);
        
        if (relevanceScore > 0) {
          results.push({
            id: `idea_${idea.id}`,
            type: 'idea',
            title: idea.title,
            description: idea.description || '',
            relevanceScore,
            metadata: {
              status: idea.status,
              aiAssessment: idea.aiAssessment,
            },
            url: `/ideas/${idea.id}`,
          });
        }
      }

      return results;
    } catch (error) {
      console.error('Error searching ideas:', error);
      return [];
    }
  }

  private async searchUsers(searchTerms: string[], userId?: number, filters: any = {}): Promise<SearchResult[]> {
    try {
      const users = await storage.getAllUsers();
      const results: SearchResult[] = [];

      for (const user of users) {
        const relevanceScore = this.calculateUserRelevance(user, searchTerms);
        
        if (relevanceScore > 0) {
          // Apply filters
          if (filters.role && user.role !== filters.role) continue;

          results.push({
            id: `user_${user.id}`,
            type: 'user',
            title: `${user.firstName} ${user.lastName}`.trim() || user.username,
            description: `${user.role} - ${user.email}`,
            relevanceScore,
            metadata: {
              role: user.role,
              producerType: user.producerType,
              creativeSpecialization: user.creativeSpecialization,
              skillTier: user.skillTier,
              availability: user.availability,
            },
            url: `/users/${user.id}`,
          });
        }
      }

      return results;
    } catch (error) {
      console.error('Error searching users:', error);
      return [];
    }
  }

  private calculateProjectRelevance(project: Project, searchTerms: string[]): number {
    let score = 0;
    const searchableText = [
      project.phaseTitle,
      project.description,
      project.stage,
      project.status
    ].join(' ').toLowerCase();

    for (const term of searchTerms) {
      if (searchableText.includes(term)) {
        score += this.getTermWeight(term, searchableText);
      }
    }

    return Math.min(score, 1.0);
  }

  private calculateTaskRelevance(task: Task, searchTerms: string[]): number {
    let score = 0;
    const searchableText = [
      task.title,
      task.description,
      task.status,
      task.priority
    ].join(' ').toLowerCase();

    for (const term of searchTerms) {
      if (searchableText.includes(term)) {
        score += this.getTermWeight(term, searchableText);
      }
    }

    return Math.min(score, 1.0);
  }

  private calculateIdeaRelevance(idea: IdeaObjective, searchTerms: string[]): number {
    let score = 0;
    const searchableText = [
      idea.title,
      idea.description,
      idea.status
    ].join(' ').toLowerCase();

    for (const term of searchTerms) {
      if (searchableText.includes(term)) {
        score += this.getTermWeight(term, searchableText);
      }
    }

    return Math.min(score, 1.0);
  }

  private calculateUserRelevance(user: User, searchTerms: string[]): number {
    let score = 0;
    const searchableText = [
      user.firstName,
      user.lastName,
      user.username,
      user.email,
      user.role,
      user.producerType,
      user.creativeSpecialization
    ].join(' ').toLowerCase();

    for (const term of searchTerms) {
      if (searchableText.includes(term)) {
        score += this.getTermWeight(term, searchableText);
      }
    }

    return Math.min(score, 1.0);
  }

  private getTermWeight(term: string, text: string): number {
    const occurrences = (text.match(new RegExp(term, 'g')) || []).length;
    const termLength = term.length;
    
    // Longer terms and multiple occurrences get higher weight
    return (occurrences * termLength) / text.length;
  }

  private generateAggregations(results: SearchResult[]): {
    byType: Record<string, number>;
    byStatus: Record<string, number>;
  } {
    const byType: Record<string, number> = {};
    const byStatus: Record<string, number> = {};

    for (const result of results) {
      // Count by type
      byType[result.type] = (byType[result.type] || 0) + 1;

      // Count by status
      const status = result.metadata.status || 'unknown';
      byStatus[status] = (byStatus[status] || 0) + 1;
    }

    return { byType, byStatus };
  }

  // Quick search for autocomplete
  async quickSearch(query: string, limit: number = 5): Promise<SearchResult[]> {
    const searchOptions: SearchOptions = {
      query,
      limit,
      types: ['project', 'task', 'user'],
    };

    const response = await this.search(searchOptions);
    return response.results;
  }
}

export const searchService = new SearchService();
export type { SearchResult, SearchOptions, SearchResponse };