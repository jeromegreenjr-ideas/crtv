import { db } from "../db";
import { 
  projects, 
  projectStages, 
  enhancedTasks, 
  objectives,
  type InsertProject,
  type InsertProjectStage,
  type InsertEnhancedTask,
  type InsertObjective
} from "@shared/schema";

// CRTV Workflow Structure Implementation
const WORKFLOW_STAGES = [
  {
    stage: "idea_inception" as const,
    title: "Idea Inception & Validation",
    description: "Validation and strategic alignment of the idea",
    order: 1,
    deliverables: [
      "Market research analysis",
      "Competitive landscape assessment", 
      "Target audience definition",
      "Value proposition validation"
    ]
  },
  {
    stage: "product_brand_design" as const,
    title: "Product & Brand Design",
    description: "Brand and user experience definition",
    order: 2,
    deliverables: [
      "Brand identity design",
      "User experience wireframes",
      "Visual design system",
      "Brand guidelines document"
    ]
  },
  {
    stage: "campaign_development" as const,
    title: "Campaign Development",
    description: "Development of execution plans & strategies",
    order: 3,
    deliverables: [
      "Marketing strategy document",
      "Content calendar",
      "Campaign messaging framework",
      "Channel strategy plan"
    ]
  },
  {
    stage: "campaign_production" as const,
    title: "Campaign Production",
    description: "Asset creation and campaign preparation",
    order: 4,
    deliverables: [
      "Creative assets production",
      "Marketing materials creation",
      "Digital platform setup",
      "Quality assurance testing"
    ]
  },
  {
    stage: "launch_market_penetration" as const,
    title: "Launch & Market Penetration",
    description: "Deployment, monitoring, and market growth",
    order: 5,
    deliverables: [
      "Launch execution",
      "Performance monitoring setup",
      "Market penetration analysis",
      "Growth optimization plan"
    ]
  }
];

// Task templates by producer category
const TASK_TEMPLATES = {
  designer: [
    {
      title: "Create Brand Identity",
      description: "Design logo, color palette, and visual brand elements",
      skillsRequired: ["graphic-design", "branding", "adobe-creative-suite"],
      stage: "product_brand_design",
      estimatedHours: 24
    },
    {
      title: "Design User Interface",
      description: "Create wireframes and UI mockups for digital platforms",
      skillsRequired: ["ui-design", "figma", "user-experience"],
      stage: "product_brand_design",
      estimatedHours: 32
    }
  ],
  marketer: [
    {
      title: "Market Research Analysis",
      description: "Conduct comprehensive market and competitor analysis",
      skillsRequired: ["market-research", "data-analysis", "strategic-planning"],
      stage: "idea_inception",
      estimatedHours: 16
    },
    {
      title: "Content Strategy Development",
      description: "Create content calendar and messaging framework",
      skillsRequired: ["content-strategy", "copywriting", "social-media"],
      stage: "campaign_development",
      estimatedHours: 20
    }
  ],
  developer: [
    {
      title: "Technical Architecture Planning",
      description: "Design technical implementation and infrastructure",
      skillsRequired: ["system-architecture", "database-design", "api-development"],
      stage: "campaign_development",
      estimatedHours: 16
    },
    {
      title: "Platform Development",
      description: "Build and deploy digital platforms and integrations",
      skillsRequired: ["web-development", "api-integration", "deployment"],
      stage: "campaign_production",
      estimatedHours: 40
    }
  ],
  creator: [
    {
      title: "Video Content Production",
      description: "Create promotional and educational video content",
      skillsRequired: ["video-production", "editing", "storytelling"],
      stage: "campaign_production",
      estimatedHours: 24
    },
    {
      title: "Photography and Asset Creation",
      description: "Produce high-quality visual assets for marketing",
      skillsRequired: ["photography", "photo-editing", "visual-storytelling"],
      stage: "campaign_production",
      estimatedHours: 16
    }
  ]
};

export async function createProjectWithWorkflow(projectData: InsertProject): Promise<any> {
  return await db.transaction(async (tx) => {
    // 1. Create the main project
    const [project] = await tx.insert(projects).values(projectData).returning();
    
    // 2. Create objectives based on project type
    let objectives_data: InsertObjective[] = [];
    if (projectData.type === "idea") {
      objectives_data = [
        {
          projectId: project.id,
          title: "Validate Market Opportunity",
          description: "Confirm market demand and competitive positioning",
          order: 1
        },
        {
          projectId: project.id,
          title: "Develop Brand Identity",
          description: "Create distinctive brand and visual identity",
          order: 2
        },
        {
          projectId: project.id,
          title: "Execute Market Launch",
          description: "Successfully launch and gain market traction",
          order: 3
        }
      ];
    } else {
      objectives_data = [
        {
          projectId: project.id,
          title: "Achieve Defined Outcome",
          description: projectData.description || "Execute objective with measurable results",
          order: 1
        }
      ];
    }
    
    const project_objectives = await tx.insert(objectives).values(objectives_data).returning();
    
    // 3. Create workflow stages
    const stages_data: InsertProjectStage[] = WORKFLOW_STAGES.map(stage => ({
      projectId: project.id,
      stage: stage.stage,
      title: stage.title,
      description: stage.description,
      order: stage.order,
      deliverables: stage.deliverables
    }));
    
    const project_stages = await tx.insert(projectStages).values(stages_data).returning();
    
    // 4. Generate tasks for each stage based on project type and producer categories
    const tasks_data: InsertEnhancedTask[] = [];
    
    // Generate tasks for each producer category across relevant stages
    Object.entries(TASK_TEMPLATES).forEach(([category, templates]) => {
      templates.forEach(template => {
        const stage = project_stages.find(s => s.stage === template.stage);
        if (stage) {
          tasks_data.push({
            projectId: project.id,
            stageId: stage.id,
            title: template.title,
            description: template.description,
            skillsRequired: template.skillsRequired,
            producerCategory: category as any,
            estimatedHours: template.estimatedHours,
            priority: "medium"
          });
        }
      });
    });
    
    // Add project-specific tasks based on AI assessment if available
    if (projectData.nextSteps) {
      const nextSteps = Array.isArray(projectData.nextSteps) 
        ? projectData.nextSteps 
        : JSON.parse(projectData.nextSteps as string);
      
      nextSteps.forEach((step: string, index: number) => {
        const stage = project_stages[Math.min(index, project_stages.length - 1)];
        tasks_data.push({
          projectId: project.id,
          stageId: stage.id,
          title: `Next Step: ${step}`,
          description: `AI-recommended action: ${step}`,
          priority: "high",
          producerCategory: "marketer" // Default assignment
        });
      });
    }
    
    const project_tasks = await tx.insert(enhancedTasks).values(tasks_data).returning();
    
    return {
      project,
      objectives: project_objectives,
      stages: project_stages,
      tasks: project_tasks
    };
  });
}

// Function to automatically assign tasks based on producer skills and availability
export async function autoAssignTasks(projectId: number): Promise<void> {
  // Implementation for automatic task assignment based on producer categories
  // This will be expanded with actual matching logic
  console.log(`Auto-assigning tasks for project ${projectId}`);
}

// Function to generate stage-specific KPIs
export function generateStageKPIs(stage: string, projectType: string) {
  const kpiMap = {
    idea_inception: [
      "Market size validation completed",
      "Competitive analysis finalized", 
      "Target audience defined",
      "Value proposition confirmed"
    ],
    product_brand_design: [
      "Brand identity approved",
      "UI/UX designs completed",
      "Brand guidelines documented",
      "Design system established"
    ],
    campaign_development: [
      "Marketing strategy finalized",
      "Content calendar created",
      "Campaign messaging approved",
      "Channel strategy defined"
    ],
    campaign_production: [
      "Creative assets produced",
      "Marketing materials completed",
      "Platform setup finished",
      "Quality assurance passed"
    ],
    launch_market_penetration: [
      "Launch successfully executed",
      "Performance tracking active",
      "Initial market feedback collected",
      "Growth metrics established"
    ]
  };
  
  return kpiMap[stage as keyof typeof kpiMap] || [];
}