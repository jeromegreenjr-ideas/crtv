import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
import { storage } from "../storage-clean";
import type { InsertProject, InsertCheckpoint, InsertTask, InsertProducerAssignment } from "@shared/schema";

interface ProjectGenerationRequest {
  ideaObjectiveId: number;
  ideaTitle: string;
  ideaDescription: string;
  targetAudience?: string;
  budget?: string;
  timeline?: string;
}

interface ProjectStageConfig {
  stage: string;
  title: string;
  description: string;
  checkpoints: CheckpointConfig[];
}

interface CheckpointConfig {
  title: string;
  description: string;
  deliverables: string[];
  acceptanceCriteria: string[];
  order: number;
  tasks: TaskConfig[];
}

interface TaskConfig {
  title: string;
  description: string;
  producerType: string;
  requiredSkills: string[];
  estimatedHours: number;
  deliverables: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
}

export class ProjectOrchestrationService {
  
  /**
   * Main orchestration method - converts approved idea into structured 5-stage project with tasks
   */
  async submitIdeaAndCreateProjectFlow(request: ProjectGenerationRequest): Promise<{
    projects: any[];
    message: string;
  }> {
    try {
      console.log(`Starting project orchestration for idea: ${request.ideaTitle}`);
      
      // 1. Generate AI-powered project structure
      const projectStructure = await this.generateProjectStructure(request);
      
      // 2. Create projects for each stage
      const createdProjects = [];
      
      for (let i = 0; i < projectStructure.length; i++) {
        const stageConfig = projectStructure[i];
        
        // Create project for this stage
        const project = await this.createProjectForStage(request.ideaObjectiveId, i + 1, stageConfig);
        
        // Create checkpoints for this project
        const checkpoints = [];
        for (const checkpointConfig of stageConfig.checkpoints) {
          const checkpoint = await this.createCheckpointForProject(project.id, checkpointConfig);
          
          // Create tasks for this checkpoint
          const tasks = [];
          for (const taskConfig of checkpointConfig.tasks) {
            const task = await this.createTaskForCheckpoint(checkpoint.id, project.id, taskConfig);
            
            // Attempt to assign task to best-fit producer
            await this.attemptTaskAssignment(task.id, taskConfig);
            
            tasks.push(task);
          }
          
          checkpoints.push({ ...checkpoint, tasks });
        }
        
        createdProjects.push({ ...project, checkpoints });
      }
      
      // 3. Update idea status to approved/in_development
      await storage.updateIdeaObjective(request.ideaObjectiveId, {
        status: "approved",
        approvedAt: new Date(),
        currentStage: 1
      });
      
      console.log(`Project orchestration complete. Created ${createdProjects.length} projects with full task breakdown.`);
      
      return {
        projects: createdProjects,
        message: `Successfully created ${createdProjects.length} project phases with comprehensive task breakdown and producer assignments.`
      };
      
    } catch (error) {
      console.error('Project orchestration failed:', error);
      throw new Error(`Failed to create project workflow: ${error.message}`);
    }
  }
  
  /**
   * Uses AI to generate comprehensive 5-stage project structure
   */
  private async generateProjectStructure(request: ProjectGenerationRequest): Promise<ProjectStageConfig[]> {
    const prompt = `As a project management expert, break down this idea into CRTV's 5-stage workflow with detailed tasks:

IDEA: "${request.ideaTitle}"
DESCRIPTION: "${request.ideaDescription}"
TARGET AUDIENCE: "${request.targetAudience || 'General market'}"
BUDGET: "${request.budget || 'To be determined'}"

Create a comprehensive project structure with these 5 stages:
1. Idea Inception & Validation
2. Product & Brand Design  
3. Campaign Development & Preparation
4. Campaign Production & Execution
5. Launch & Market Penetration

For each stage, provide:
- 3-5 key checkpoints with specific deliverables
- 2-4 tasks per checkpoint
- Producer type needed (ux_designer, graphic_designer, frontend_developer, content_writer, marketing_strategist, etc.)
- Required skills for each task
- Estimated hours (realistic)
- Priority level

Respond in JSON format matching this structure:
{
  "stages": [
    {
      "stage": "idea_inception",
      "title": "Stage Title",
      "description": "Stage description",
      "checkpoints": [
        {
          "title": "Checkpoint Name",
          "description": "What this checkpoint delivers",
          "deliverables": ["Deliverable 1", "Deliverable 2"],
          "acceptanceCriteria": ["Criteria 1", "Criteria 2"],
          "order": 1,
          "tasks": [
            {
              "title": "Task Name",
              "description": "Detailed task description",
              "producerType": "ux_designer",
              "requiredSkills": ["skill1", "skill2"],
              "estimatedHours": 8,
              "deliverables": "What producer delivers",
              "priority": "medium"
            }
          ]
        }
      ]
    }
  ]
}`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          { role: "system", content: "You are a project management expert specializing in creative technology ventures. Provide detailed, actionable project breakdowns." },
          { role: "user", content: prompt }
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      
      if (!result.stages || !Array.isArray(result.stages)) {
        throw new Error('Invalid AI response structure');
      }
      
      return result.stages;
      
    } catch (error) {
      console.error('AI project generation failed:', error);
      
      // Fallback to predefined structure if AI fails
      return this.getFallbackProjectStructure();
    }
  }
  
  /**
   * Creates a project record for a specific stage
   */
  private async createProjectForStage(ideaObjectiveId: number, phaseNumber: number, stageConfig: ProjectStageConfig): Promise<any> {
    const projectData: InsertProject = {
      ideaObjectiveId,
      phaseNumber,
      phaseTitle: stageConfig.title,
      stage: stageConfig.stage as any,
      description: stageConfig.description,
      status: "not_started",
      progress: 0,
    };
    
    return await storage.createProject(projectData);
  }
  
  /**
   * Creates a checkpoint within a project
   */
  private async createCheckpointForProject(projectId: number, checkpointConfig: CheckpointConfig): Promise<any> {
    const checkpointData: InsertCheckpoint = {
      projectId,
      title: checkpointConfig.title,
      description: checkpointConfig.description,
      deliverables: checkpointConfig.deliverables,
      acceptanceCriteria: checkpointConfig.acceptanceCriteria,
      order: checkpointConfig.order,
      status: "pending",
      completionPercentage: 0,
    };
    
    return await storage.createCheckpoint(checkpointData);
  }
  
  /**
   * Creates a task within a checkpoint
   */
  private async createTaskForCheckpoint(checkpointId: number, projectId: number, taskConfig: TaskConfig): Promise<any> {
    const taskData: InsertTask = {
      checkpointId,
      projectId,
      title: taskConfig.title,
      description: taskConfig.description,
      producerType: taskConfig.producerType as any,
      requiredSkills: taskConfig.requiredSkills,
      status: "pending",
      priority: taskConfig.priority as any,
      estimatedHours: taskConfig.estimatedHours,
      deliverables: taskConfig.deliverables,
      assignmentMethod: "auto",
    };
    
    return await storage.createTask(taskData);
  }
  
  /**
   * Attempts to assign task to best-fit producer based on skill scores
   */
  private async attemptTaskAssignment(taskId: number, taskConfig: TaskConfig): Promise<void> {
    try {
      // Get available producers of the required type
      const availableProducers = await storage.getAvailableProducers(taskConfig.producerType, 5);
      
      if (availableProducers.length === 0) {
        console.log(`No available producers found for task type: ${taskConfig.producerType}`);
        return;
      }
      
      // For now, assign to the highest-rated available producer
      // TODO: Enhance with skill-score matching from Sprint 1 data
      const bestProducer = availableProducers[0];
      
      // Update task with assignment
      await storage.updateTask(taskId, {
        assignedTo: bestProducer.id,
        status: "assigned",
        assignmentMethod: "auto"
      });
      
      // Create producer assignment record
      const assignment: InsertProducerAssignment = {
        producerId: bestProducer.id,
        taskId: taskId,
      };
      
      await storage.createProducerAssignment(assignment);
      
      console.log(`Assigned task ${taskId} to producer ${bestProducer.id} (${bestProducer.username})`);
      
    } catch (error) {
      console.error(`Failed to assign task ${taskId}:`, error);
      // Continue execution - assignment can be done manually later
    }
  }
  
  /**
   * Enhanced producer matching using Sprint 1 skill assessment data
   */
  private async findBestProducerForTask(taskConfig: TaskConfig): Promise<string | null> {
    try {
      // Get producers of the required type
      const producers = await storage.getAvailableProducers(taskConfig.producerType);
      
      if (producers.length === 0) {
        return null;
      }
      
      // Get skill assessments for each producer
      const producerScores = await Promise.all(
        producers.map(async (producer) => {
          const skills = await storage.getProducerSkillAssessments(producer.id);
          
          // Calculate match score based on required skills
          let totalScore = 0;
          let skillCount = 0;
          
          for (const requiredSkill of taskConfig.requiredSkills) {
            const skillAssessment = skills.find(s => 
              s.skillCategory === requiredSkill || 
              s.skillCategory === taskConfig.producerType
            );
            
            if (skillAssessment) {
              totalScore += Number(skillAssessment.aiScore) || 5;
              skillCount++;
            }
          }
          
          const averageScore = skillCount > 0 ? totalScore / skillCount : 5;
          
          return {
            producer,
            matchScore: averageScore,
            availability: producer.availability
          };
        })
      );
      
      // Sort by match score and availability
      const sortedProducers = producerScores
        .filter(p => p.availability)
        .sort((a, b) => b.matchScore - a.matchScore);
      
      return sortedProducers.length > 0 ? sortedProducers[0].producer.id : null;
      
    } catch (error) {
      console.error('Error in producer matching:', error);
      return null;
    }
  }
  
  /**
   * Fallback project structure if AI fails
   */
  private getFallbackProjectStructure(): ProjectStageConfig[] {
    return [
      {
        stage: "idea_inception",
        title: "Idea Inception & Validation",
        description: "Market research, feasibility analysis, and concept validation",
        checkpoints: [
          {
            title: "Market Research & Analysis",
            description: "Comprehensive market research and competitive analysis",
            deliverables: ["Market research report", "Competitive analysis", "Target audience profile"],
            acceptanceCriteria: ["Research covers primary competitors", "Target audience clearly defined"],
            order: 1,
            tasks: [
              {
                title: "Conduct Market Research",
                description: "Research target market, trends, and opportunities",
                producerType: "data_analyst",
                requiredSkills: ["market_research", "data_analysis"],
                estimatedHours: 16,
                deliverables: "Market research report with insights and recommendations",
                priority: "high"
              },
              {
                title: "Competitive Analysis",
                description: "Analyze key competitors and their strategies",
                producerType: "marketing_strategist",
                requiredSkills: ["competitive_analysis", "strategic_thinking"],
                estimatedHours: 12,
                deliverables: "Competitive landscape analysis and positioning recommendations",
                priority: "high"
              }
            ]
          }
        ]
      },
      {
        stage: "product_brand_design",
        title: "Product & Brand Design",
        description: "UX/UI design, brand identity, and prototype development",
        checkpoints: [
          {
            title: "Brand Identity Development",
            description: "Create comprehensive brand identity and guidelines",
            deliverables: ["Brand identity package", "Logo design", "Brand guidelines"],
            acceptanceCriteria: ["Brand reflects target audience values", "Guidelines are comprehensive"],
            order: 1,
            tasks: [
              {
                title: "Design Brand Identity",
                description: "Create logo, color palette, and brand guidelines",
                producerType: "brand_designer",
                requiredSkills: ["brand_design", "logo_design", "color_theory"],
                estimatedHours: 24,
                deliverables: "Complete brand identity package with guidelines",
                priority: "high"
              }
            ]
          }
        ]
      },
      {
        stage: "campaign_development",
        title: "Campaign Development & Preparation",
        description: "Marketing strategy, content planning, and campaign preparation",
        checkpoints: [
          {
            title: "Marketing Strategy Development",
            description: "Comprehensive marketing strategy and campaign planning",
            deliverables: ["Marketing strategy document", "Campaign plan", "Content calendar"],
            acceptanceCriteria: ["Strategy aligns with business goals", "Campaign plan is actionable"],
            order: 1,
            tasks: [
              {
                title: "Develop Marketing Strategy",
                description: "Create comprehensive marketing strategy and plan",
                producerType: "marketing_strategist",
                requiredSkills: ["marketing_strategy", "campaign_planning"],
                estimatedHours: 20,
                deliverables: "Marketing strategy document with campaign roadmap",
                priority: "high"
              }
            ]
          }
        ]
      },
      {
        stage: "campaign_production",
        title: "Campaign Production & Execution",
        description: "Technical implementation, content creation, and system integration",
        checkpoints: [
          {
            title: "Technical Implementation",
            description: "Build and integrate technical components",
            deliverables: ["Technical implementation", "System integration", "Testing results"],
            acceptanceCriteria: ["All systems function correctly", "Integration tests pass"],
            order: 1,
            tasks: [
              {
                title: "Frontend Development",
                description: "Build responsive user interface",
                producerType: "frontend_developer",
                requiredSkills: ["react", "typescript", "responsive_design"],
                estimatedHours: 40,
                deliverables: "Fully functional frontend application",
                priority: "high"
              }
            ]
          }
        ]
      },
      {
        stage: "launch_market_penetration",
        title: "Launch & Market Penetration",
        description: "Launch execution, performance monitoring, and market penetration",
        checkpoints: [
          {
            title: "Launch Execution",
            description: "Execute product launch and monitor initial performance",
            deliverables: ["Launch execution", "Performance metrics", "Post-launch analysis"],
            acceptanceCriteria: ["Launch executes successfully", "Metrics are tracked"],
            order: 1,
            tasks: [
              {
                title: "Execute Launch Campaign",
                description: "Coordinate and execute product launch",
                producerType: "marketing_strategist",
                requiredSkills: ["launch_management", "campaign_execution"],
                estimatedHours: 32,
                deliverables: "Successful product launch with performance tracking",
                priority: "urgent"
              }
            ]
          }
        ]
      }
    ];
  }
  
  /**
   * Get project board view for stakeholder
   */
  async getProjectBoardView(ideaObjectiveId: number): Promise<any> {
    try {
      const ideaObjective = await storage.getIdeaObjective(ideaObjectiveId);
      if (!ideaObjective) {
        throw new Error("Idea/Objective not found");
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

      return {
        ideaObjective,
        projects: projectsWithDetails,
        overallProgress: this.calculateOverallProgress(projectsWithDetails),
        currentStage: ideaObjective.currentStage || 1,
      };
    } catch (error) {
      console.error("Error fetching project board view:", error);
      throw error;
    }
  }
  
  /**
   * Calculate overall progress across all projects
   */
  private calculateOverallProgress(projects: any[]): number {
    if (projects.length === 0) return 0;
    
    const totalTasks = projects.reduce((sum, p) => sum + p.taskCount, 0);
    const completedTasks = projects.reduce((sum, p) => sum + p.completedTaskCount, 0);
    
    return totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  }
}

export const projectOrchestration = new ProjectOrchestrationService();