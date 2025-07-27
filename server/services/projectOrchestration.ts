import { storageV2 } from "../storage-v2";
import { 
  InsertProject, 
  InsertCheckpoint, 
  InsertTask,
  InsertProjectTag,
  IdeaObjective 
} from "@shared/schema";

// Define the 5-stage workflow structure
const WORKFLOW_STAGES = [
  {
    stage: "idea_inception" as const,
    phaseNumber: 1,
    title: "Idea Inception & Validation",
    description: "Initial concept validation, market research, and feasibility analysis",
    checkpoints: [
      {
        title: "Market Research Complete",
        description: "Comprehensive market analysis and competitor research",
        requiredRoles: ["marketing_strategist", "data_analyst"],
      },
      {
        title: "Feasibility Study Approved",
        description: "Technical and business feasibility assessment",
        requiredRoles: ["strategist", "analyst"],
      },
      {
        title: "Concept Validation",
        description: "Initial concept testing and stakeholder feedback",
        requiredRoles: ["ux_designer", "marketing_strategist"],
      },
    ],
  },
  {
    stage: "product_brand_design" as const,
    phaseNumber: 2,
    title: "Product & Brand Design",
    description: "Design system creation, brand identity, and product design",
    checkpoints: [
      {
        title: "Brand Identity Finalized",
        description: "Logo, color scheme, typography, and brand guidelines",
        requiredRoles: ["brand_designer", "graphic_designer"],
      },
      {
        title: "UX/UI Design Complete",
        description: "Wireframes, mockups, and interactive prototypes",
        requiredRoles: ["ux_designer", "graphic_designer"],
      },
      {
        title: "Design System Documentation",
        description: "Component library and design standards",
        requiredRoles: ["ux_designer", "frontend_developer"],
      },
      {
        title: "User Testing Results",
        description: "Usability testing and design iteration",
        requiredRoles: ["ux_designer", "data_analyst"],
      },
    ],
  },
  {
    stage: "campaign_development" as const,
    phaseNumber: 3,
    title: "Campaign Development",
    description: "Marketing strategy, content creation, and campaign planning",
    checkpoints: [
      {
        title: "Campaign Strategy Approved",
        description: "Marketing channels, messaging, and target audience definition",
        requiredRoles: ["marketing_strategist", "content_writer"],
      },
      {
        title: "Content Calendar Ready",
        description: "Content planning and scheduling across channels",
        requiredRoles: ["content_writer", "social_media_manager"],
      },
      {
        title: "Creative Assets Produced",
        description: "Visual and multimedia content for campaigns",
        requiredRoles: ["graphic_designer", "video_creator", "photographer"],
      },
      {
        title: "SEO Strategy Implemented",
        description: "Search optimization and content optimization",
        requiredRoles: ["seo_specialist", "content_writer"],
      },
    ],
  },
  {
    stage: "campaign_production" as const,
    phaseNumber: 4,
    title: "Campaign Production",
    description: "Technical implementation, platform development, and content production",
    checkpoints: [
      {
        title: "Platform Development Complete",
        description: "Website/app development and testing",
        requiredRoles: ["frontend_developer", "backend_developer", "fullstack_developer"],
      },
      {
        title: "Content Production Finished",
        description: "All campaign content created and approved",
        requiredRoles: ["copywriter", "video_creator", "graphic_designer"],
      },
      {
        title: "Integration Testing Passed",
        description: "System integration and quality assurance",
        requiredRoles: ["fullstack_developer", "data_analyst"],
      },
      {
        title: "Pre-Launch Review",
        description: "Final review and approval before launch",
        requiredRoles: ["marketing_strategist", "project_manager"],
      },
    ],
  },
  {
    stage: "launch_market_penetration" as const,
    phaseNumber: 5,
    title: "Launch & Market Penetration",
    description: "Product launch, marketing activation, and performance monitoring",
    checkpoints: [
      {
        title: "Launch Execution",
        description: "Coordinated launch across all channels",
        requiredRoles: ["social_media_manager", "marketing_strategist"],
      },
      {
        title: "Performance Monitoring Setup",
        description: "Analytics and tracking implementation",
        requiredRoles: ["data_analyst", "marketing_strategist"],
      },
      {
        title: "Initial Results Analysis",
        description: "First week performance review and optimization",
        requiredRoles: ["data_analyst", "marketing_strategist"],
      },
      {
        title: "Market Penetration Report",
        description: "30-day performance and market impact assessment",
        requiredRoles: ["data_analyst", "marketing_strategist"],
      },
    ],
  },
];

// Task templates for different checkpoint types
const TASK_TEMPLATES = {
  "Market Research Complete": [
    {
      title: "Conduct competitor analysis",
      description: "Research and document top 10 competitors in the market",
      producerType: "data_analyst" as const,
      estimatedHours: 8,
    },
    {
      title: "Create market sizing report",
      description: "Analyze total addressable market and growth projections",
      producerType: "marketing_strategist" as const,
      estimatedHours: 6,
    },
  ],
  "Brand Identity Finalized": [
    {
      title: "Design logo variations",
      description: "Create primary logo and variations for different use cases",
      producerType: "brand_designer" as const,
      estimatedHours: 12,
    },
    {
      title: "Develop color palette",
      description: "Define primary and secondary colors with usage guidelines",
      producerType: "brand_designer" as const,
      estimatedHours: 4,
    },
    {
      title: "Create brand guidelines document",
      description: "Comprehensive brand usage and style guide",
      producerType: "graphic_designer" as const,
      estimatedHours: 8,
    },
  ],
  "Platform Development Complete": [
    {
      title: "Set up development environment",
      description: "Configure project structure and development tools",
      producerType: "fullstack_developer" as const,
      estimatedHours: 4,
    },
    {
      title: "Implement core features",
      description: "Build main functionality based on requirements",
      producerType: "fullstack_developer" as const,
      estimatedHours: 40,
    },
    {
      title: "Create responsive UI",
      description: "Implement responsive design across devices",
      producerType: "frontend_developer" as const,
      estimatedHours: 20,
    },
    {
      title: "Set up backend APIs",
      description: "Develop and test all required API endpoints",
      producerType: "backend_developer" as const,
      estimatedHours: 24,
    },
  ],
};

export class ProjectOrchestrationService {
  /**
   * Main entry point: Submit an idea/objective and create full project workflow
   * This is the orchestration trigger that transforms ideas into trackable workflows
   */
  async submitIdeaAndCreateProjectFlow(ideaObjectiveData: {
    title: string;
    description: string;
    type: "idea" | "objective";
    submittedById: string;
    targetAudience?: string;
    budget?: string;
    expectedOutcomes?: string[];
    aiAssessment?: any;
  }): Promise<{
    ideaObjective: IdeaObjective;
    projects: any[];
    totalCheckpoints: number;
    totalTasks: number;
  }> {
    // 1. Create the IdeaObjective
    const ideaObjective = await storageV2.createIdeaObjective({
      ...ideaObjectiveData,
      status: "submitted",
      qualityScore: ideaObjectiveData.aiAssessment?.overallScore || null,
      feasibilityScore: ideaObjectiveData.aiAssessment?.feasibilityScore || null,
      innovationScore: ideaObjectiveData.aiAssessment?.innovationScore || null,
      marketPotential: ideaObjectiveData.aiAssessment?.marketPotential || null,
      overallScore: ideaObjectiveData.aiAssessment?.overallScore || null,
      aiAssessment: ideaObjectiveData.aiAssessment ? JSON.stringify(ideaObjectiveData.aiAssessment) : null,
    });

    // 2. Automatically create the 5-stage project workflow
    const { projects, checkpointCount, taskCount } = await this.createProjectWorkflow(ideaObjective.id);

    // 3. Update IdeaObjective status to approved (since workflow is created)
    await storageV2.updateIdeaObjective(ideaObjective.id, {
      status: "approved",
      approvedAt: new Date(),
      currentStage: 1,
    });

    return {
      ideaObjective,
      projects,
      totalCheckpoints: checkpointCount,
      totalTasks: taskCount,
    };
  }

  /**
   * Creates the complete 5-stage project structure when an idea/objective is approved
   */
  async createProjectWorkflow(ideaObjectiveId: number, directorId?: string, projectManagerId?: string): Promise<{
    projects: any[];
    checkpointCount: number;
    taskCount: number;
  }> {
    const ideaObjective = await storageV2.getIdeaObjective(ideaObjectiveId);
    if (!ideaObjective) {
      throw new Error("Idea/Objective not found");
    }

    const createdProjects = [];
    let totalCheckpoints = 0;
    let totalTasks = 0;

    // Create 5 projects (one for each stage)
    for (const stageConfig of WORKFLOW_STAGES) {
      const project = await storageV2.createProject({
        ideaObjectiveId,
        phaseNumber: stageConfig.phaseNumber,
        phaseTitle: stageConfig.title,
        stage: stageConfig.stage,
        description: stageConfig.description,
        status: stageConfig.phaseNumber === 1 ? "in_progress" : "not_started",
        directorId,
        projectManagerId,
        deliverables: stageConfig.checkpoints.map(cp => cp.title),
        kpis: this.generateKPIsForStage(stageConfig.stage),
      });

      createdProjects.push(project);

      // Create checkpoints for this project/stage
      for (let i = 0; i < stageConfig.checkpoints.length; i++) {
        const checkpointConfig = stageConfig.checkpoints[i];
        const checkpoint = await storageV2.createCheckpoint({
          projectId: project.id,
          title: checkpointConfig.title,
          description: checkpointConfig.description,
          order: i + 1,
          requiredRoles: checkpointConfig.requiredRoles,
          status: i === 0 && stageConfig.phaseNumber === 1 ? "in_progress" : "pending",
          deliverables: [],
          acceptanceCriteria: this.generateAcceptanceCriteria(checkpointConfig.title),
        });

        totalCheckpoints++;

        // Create task templates for this checkpoint
        const tasksCreated = await this.createTasksForCheckpoint(checkpoint.id, project.id, checkpointConfig.title);
        totalTasks += tasksCreated;
      }

      // Tag the director and PM to the project
      if (directorId) {
        await storageV2.createProjectTag({
          projectId: project.id,
          userId: directorId,
          roleTaggedAs: "director",
          isPrimary: true,
        });
      }

      if (projectManagerId) {
        await storageV2.createProjectTag({
          projectId: project.id,
          userId: projectManagerId,
          roleTaggedAs: "project_manager",
          isPrimary: true,
        });
      }
    }

    // Update the idea/objective status
    await storageV2.updateIdeaObjective(ideaObjectiveId, {
      status: "in_development",
    });

    return {
      projects: createdProjects,
      checkpointCount: totalCheckpoints,
      taskCount: totalTasks,
    };
  }

  /**
   * Creates tasks for a checkpoint based on templates
   */
  private async createTasksForCheckpoint(checkpointId: number, projectId: number, checkpointTitle: string): Promise<number> {
    const templates = TASK_TEMPLATES[checkpointTitle as keyof typeof TASK_TEMPLATES] || [];
    
    for (let i = 0; i < templates.length; i++) {
      const template = templates[i];
      await storageV2.createTask({
        checkpointId,
        projectId,
        title: template.title,
        description: template.description,
        producerType: template.producerType,
        requiredSkills: this.getRequiredSkillsForProducerType(template.producerType),
        status: "pending",
        priority: i === 0 ? "high" : "medium",
        estimatedHours: template.estimatedHours,
        deliverables: "",
      });
    }

    // Always create at least 3 tasks per checkpoint if none from templates
    if (templates.length === 0) {
      const defaultTasks = [
        { title: `Research and planning for ${checkpointTitle}`, priority: "high" },
        { title: `Implementation of ${checkpointTitle}`, priority: "medium" },
        { title: `Review and validation of ${checkpointTitle}`, priority: "medium" },
      ];

      for (const task of defaultTasks) {
        await storageV2.createTask({
          checkpointId,
          projectId,
          title: task.title,
          description: `Task for checkpoint: ${checkpointTitle}`,
          status: "pending",
          priority: task.priority as any,
          estimatedHours: 4,
          deliverables: "",
        });
      }
      return defaultTasks.length;
    }

    return templates.length;
  }

  /**
   * Generates KPIs based on the stage
   */
  private generateKPIsForStage(stage: string): string[] {
    const kpiMap: Record<string, string[]> = {
      idea_inception: [
        "Market size validated",
        "Feasibility score > 7/10",
        "Stakeholder approval obtained",
      ],
      product_brand_design: [
        "Design approval from stakeholders",
        "Usability score > 8/10",
        "Brand consistency score > 90%",
      ],
      campaign_development: [
        "Content calendar 100% filled",
        "Campaign reach projection met",
        "Budget allocation approved",
      ],
      campaign_production: [
        "All features implemented",
        "0 critical bugs",
        "Performance benchmarks met",
      ],
      launch_market_penetration: [
        "Launch day traffic targets met",
        "Conversion rate > 2%",
        "Social media engagement > 5%",
      ],
    };

    return kpiMap[stage] || [];
  }

  /**
   * Generates acceptance criteria for checkpoints
   */
  private generateAcceptanceCriteria(checkpointTitle: string): string[] {
    const criteriaMap: Record<string, string[]> = {
      "Market Research Complete": [
        "Competitor analysis covers at least 10 competitors",
        "Market size data from 3+ reliable sources",
        "Growth projections for next 5 years included",
      ],
      "Brand Identity Finalized": [
        "Logo works at multiple sizes (favicon to billboard)",
        "Color palette includes accessibility considerations",
        "Typography hierarchy clearly defined",
      ],
      "Platform Development Complete": [
        "All user stories implemented and tested",
        "Performance metrics meet requirements",
        "Security audit completed",
      ],
    };

    return criteriaMap[checkpointTitle] || [
      "All deliverables completed",
      "Quality standards met",
      "Stakeholder approval received",
    ];
  }

  /**
   * Maps producer types to required skills
   */
  private getRequiredSkillsForProducerType(producerType: string): string[] {
    const skillMap: Record<string, string[]> = {
      ux_designer: ["Figma", "User Research", "Prototyping", "Wireframing"],
      graphic_designer: ["Adobe Creative Suite", "Typography", "Color Theory"],
      brand_designer: ["Brand Strategy", "Visual Identity", "Style Guides"],
      content_writer: ["SEO Writing", "Copywriting", "Content Strategy"],
      social_media_manager: ["Social Media Strategy", "Community Management", "Analytics"],
      seo_specialist: ["Technical SEO", "Keyword Research", "Analytics"],
      frontend_developer: ["React", "TypeScript", "CSS", "Responsive Design"],
      backend_developer: ["Node.js", "Database Design", "API Development"],
      fullstack_developer: ["React", "Node.js", "Database", "DevOps"],
      video_creator: ["Video Editing", "Motion Graphics", "Storyboarding"],
      photographer: ["Photography", "Photo Editing", "Lighting"],
      copywriter: ["Creative Writing", "Brand Voice", "Headlines"],
      data_analyst: ["Data Analysis", "SQL", "Visualization", "Statistics"],
      marketing_strategist: ["Market Analysis", "Campaign Planning", "ROI Analysis"],
    };

    return skillMap[producerType] || ["General Skills"];
  }

  /**
   * Automatically assigns producers to tasks based on availability and skills
   */
  async autoAssignProducers(checkpointId: number): Promise<void> {
    const tasks = await storageV2.getTasks({ checkpointId });
    
    for (const task of tasks) {
      if (task.assignedTo || !task.producerType) continue;

      // Find available producers of the required type
      const availableProducers = await storageV2.getAvailableProducers(task.producerType, 7);
      
      // Filter by workload
      const producersWithCapacity = [];
      for (const producer of availableProducers) {
        const workload = await storageV2.getProducerWorkload(producer.id);
        if (workload < (producer.maxActiveProjects || 5)) {
          producersWithCapacity.push({ producer, workload });
        }
      }

      // Sort by lowest workload and highest rating
      producersWithCapacity.sort((a, b) => {
        if (a.workload !== b.workload) {
          return a.workload - b.workload;
        }
        return (b.producer.performanceRating || 0) - (a.producer.performanceRating || 0);
      });

      if (producersWithCapacity.length > 0) {
        const selectedProducer = producersWithCapacity[0].producer;
        
        // Assign the task
        await storageV2.updateTask(task.id, {
          assignedTo: selectedProducer.id,
          assignmentMethod: "auto",
          status: "assigned",
        });

        // Create producer assignment record
        await storageV2.createProducerAssignment({
          producerId: selectedProducer.id,
          taskId: task.id,
        });

        // Send notification
        await storageV2.createNotification({
          userId: selectedProducer.id,
          title: "New Task Assigned",
          content: `You have been assigned to: ${task.title}`,
          type: "task_assignment",
          relatedTaskId: task.id,
        });
      }
    }
  }

  /**
   * Updates progress and status rollup
   */
  async updateProgressRollup(taskId: number): Promise<void> {
    const task = await storageV2.getTask(taskId);
    if (!task) return;

    // Update checkpoint progress
    const checkpointProgress = await storageV2.calculateCheckpointProgress(task.checkpointId);
    await storageV2.updateCheckpoint(task.checkpointId, {
      completionPercentage: checkpointProgress,
      status: checkpointProgress === 100 ? "completed" : 
              checkpointProgress > 0 ? "in_progress" : "pending",
    });

    // Update project progress
    const projectProgress = await storageV2.calculateProjectProgress(task.projectId);
    await storageV2.updateProject(task.projectId, {
      progress: projectProgress,
      status: projectProgress === 100 ? "completed" :
              projectProgress > 0 ? "in_progress" : "not_started",
    });

    // Update idea/objective progress
    const project = await storageV2.getProject(task.projectId);
    if (project) {
      const ideaProgress = await storageV2.calculateIdeaObjectiveProgress(project.ideaObjectiveId);
      await storageV2.updateIdeaObjective(project.ideaObjectiveId, {
        currentStage: Math.ceil((ideaProgress / 100) * 5) || 1,
      });
    }
  }
}

// Export singleton instance
export const projectOrchestrationService = new ProjectOrchestrationService();