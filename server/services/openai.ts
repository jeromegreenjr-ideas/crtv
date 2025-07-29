import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key" 
});

export interface IdeaAssessment {
  qualityScore: number;
  feasibilityScore: number;
  innovationScore: number;
  marketPotential: number;
  overallScore: number;
  feedback: string;
  recommendations: string[];
  risks: string[];
  nextSteps: string[];
  // Enhanced categorization for project phases
  suggestedPhase: "design" | "development" | "deployment";
  phaseBreakdown: {
    design: string[];
    development: string[];
    deployment: string[];
  };
  checkpoints: string[];
  // Pricing breakdown for 5 project phases
  pricingBreakdown: {
    phase1_inception_validation: PricingPhase;
    phase2_product_brand_design: PricingPhase;
    phase3_campaign_development: PricingPhase;
    phase4_campaign_production: PricingPhase;
    phase5_launch_market_penetration: PricingPhase;
    setupFee: number;
    totalProjectCost: number;
    paymentStructure: string;
  };
  passesThreshold: boolean; // True if overall score >= 7
}

export interface PricingPhase {
  phaseName: string;
  estimatedHours: number;
  hourlyRate: number;
  checkpointCount: number;
  pricePerCheckpoint: number;
  totalPhasePrice: number;
  keyDeliverables: string[];
}

export interface ProjectBrief {
  title: string;
  executiveSummary: string;
  problemStatement: string;
  proposedSolution: string;
  objectives: string[];
  goals: string[];
  keyMilestones: string[];
  timeline: string;
  requiredResources: string[];
  successMetrics: string[];
  riskAssessment: string;
}

export async function assessIdeaQuality(
  ideaTitle: string,
  ideaDescription: string,
  targetAudience?: string,
  budget?: string,
  type: "idea" | "objective" = "idea",
  expectedOutcome?: string
): Promise<IdeaAssessment> {
  try {
    const isIdea = type === "idea";
    const itemType = isIdea ? "idea" : "objective";
    const itemTypeCapitalized = isIdea ? "Idea" : "Objective";
    
    const prompt = `
      You are an expert ${itemType} assessment consultant. Analyze the following ${itemType} and provide a comprehensive assessment.

      ${itemTypeCapitalized} Title: ${ideaTitle}
      Description: ${ideaDescription}
      ${targetAudience ? `${isIdea ? 'Target Audience' : 'Stakeholders'}: ${targetAudience}` : ''}
      ${budget ? `Budget: ${budget}` : ''}
      ${expectedOutcome ? `${isIdea ? 'Expected Impact' : 'Success Criteria'}: ${expectedOutcome}` : ''}

      Assess the ${itemType} on the following criteria (1-10 scale):
      - Quality Score: Overall concept quality and clarity
      - Feasibility Score: How realistic is implementation${isIdea ? '' : ' and achievement'}
      - Innovation Score: Level of creativity and ${isIdea ? 'uniqueness' : 'strategic thinking'}
      - Market Potential: ${isIdea ? 'Commercial viability and demand' : 'Strategic value and impact'}

      ${isIdea ? 
        'Focus on creativity, innovation, and market opportunity. Consider how this idea could be developed into a viable product or service.' :
        'Focus on strategic alignment, measurable outcomes, and organizational impact. Consider how this objective aligns with business goals and can be achieved.'
      }

      Provide your assessment in JSON format with the following structure:
      {
        "qualityScore": number,
        "feasibilityScore": number,
        "innovationScore": number,
        "marketPotential": number,
        "overallScore": number,
        "feedback": "detailed feedback",
        "recommendations": ["rec1", "rec2", "rec3"],
        "risks": ["risk1", "risk2", "risk3"],
        "nextSteps": ["step1", "step2", "step3"],
        "suggestedPhase": "design|development|deployment",
        "phaseBreakdown": {
          "design": ["design task 1", "design task 2", "design task 3"],
          "development": ["dev task 1", "dev task 2", "dev task 3"],
          "deployment": ["deploy task 1", "deploy task 2", "deploy task 3"]
        },
        "checkpoints": ["checkpoint 1", "checkpoint 2", "checkpoint 3"],
        "pricingEstimate": {
          "phase1_hours": number,
          "phase2_hours": number,
          "phase3_hours": number,
          "phase4_hours": number,
          "phase5_hours": number,
          "complexity": "low|medium|high",
          "taskCount": number
        }
      }

      Rules for phase categorization:
      - DESIGN: Strategic planning, conceptual work, research, wireframing, prototyping
      - DEVELOPMENT: Implementation, coding, content creation, testing, refinement
      - DEPLOYMENT: Launch preparation, marketing, distribution, scaling, maintenance

      Choose the most appropriate starting phase based on the current state and requirements.
      Break down the ${itemType} into specific tasks for each phase and define key checkpoints.
      
      For pricing estimation, estimate hours needed for each of the 5 CRTV project phases:
      1. Phase 1 - Idea Inception & Validation (market research, feasibility studies)
      2. Phase 2 - Product & Brand Design (UX/UI, brand identity, prototyping)
      3. Phase 3 - Campaign Development (strategy, content planning, messaging)
      4. Phase 4 - Campaign Production (technical implementation, content creation)
      5. Phase 5 - Launch & Market Penetration (launch execution, performance monitoring)
      
      Assess complexity level (low/medium/high) and estimate total task count for setup fee calculation.
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert idea assessment consultant. Provide thorough, constructive feedback on ideas and concepts."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 1500
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    const overallScore = Math.max(1, Math.min(10, result.overallScore || 5));
    
    // Calculate pricing breakdown based on AI estimates and market rates
    const pricingEstimate = result.pricingEstimate || {};
    const baseHourlyRate = 85; // Market rate for professional services
    const checkpointMultiplier = 2.5; // Multiplier for checkpoint-based pricing
    
    // Phase configurations with market-based pricing
    const phaseConfigs = [
      {
        key: 'phase1_inception_validation',
        name: 'Idea Inception & Validation',
        hours: pricingEstimate.phase1_hours || 40,
        checkpoints: 3
      },
      {
        key: 'phase2_product_brand_design',
        name: 'Product & Brand Design',
        hours: pricingEstimate.phase2_hours || 60,
        checkpoints: 4
      },
      {
        key: 'phase3_campaign_development',
        name: 'Campaign Development & Preparation',
        hours: pricingEstimate.phase3_hours || 50,
        checkpoints: 4
      },
      {
        key: 'phase4_campaign_production',
        name: 'Campaign Production & Execution',
        hours: pricingEstimate.phase4_hours || 80,
        checkpoints: 5
      },
      {
        key: 'phase5_launch_market_penetration',
        name: 'Launch & Market Penetration',
        hours: pricingEstimate.phase5_hours || 35,
        checkpoints: 3
      }
    ];
    
    // Calculate pricing for each phase
    const pricingBreakdown: any = {};
    let totalProjectCost = 0;
    
    phaseConfigs.forEach(phase => {
      const totalPhasePrice = phase.hours * baseHourlyRate;
      const pricePerCheckpoint = totalPhasePrice / phase.checkpoints;
      
      pricingBreakdown[phase.key] = {
        phaseName: phase.name,
        estimatedHours: phase.hours,
        hourlyRate: baseHourlyRate,
        checkpointCount: phase.checkpoints,
        pricePerCheckpoint: Math.round(pricePerCheckpoint),
        totalPhasePrice: totalPhasePrice,
        keyDeliverables: [`${phase.name} deliverables`, 'Progress reviews', 'Quality assessments']
      };
      
      totalProjectCost += totalPhasePrice;
    });
    
    // Calculate setup fee based on complexity and task count
    const complexity = pricingEstimate.complexity || 'medium';
    const taskCount = pricingEstimate.taskCount || 25;
    const complexityMultiplier = complexity === 'high' ? 1.5 : complexity === 'low' ? 0.7 : 1.0;
    const setupFee = Math.round((taskCount * 50 + 500) * complexityMultiplier);
    
    pricingBreakdown.setupFee = setupFee;
    pricingBreakdown.totalProjectCost = totalProjectCost + setupFee;
    pricingBreakdown.paymentStructure = 'Setup fee due upon project initiation. Phase payments due upon checkpoint completion.';
    
    return {
      qualityScore: Math.max(1, Math.min(10, result.qualityScore || 5)),
      feasibilityScore: Math.max(1, Math.min(10, result.feasibilityScore || 5)),
      innovationScore: Math.max(1, Math.min(10, result.innovationScore || 5)),
      marketPotential: Math.max(1, Math.min(10, result.marketPotential || 5)),
      overallScore,
      feedback: result.feedback || 'No feedback provided',
      recommendations: result.recommendations || [],
      risks: result.risks || [],
      nextSteps: result.nextSteps || [],
      suggestedPhase: result.suggestedPhase || 'design',
      phaseBreakdown: result.phaseBreakdown || {
        design: [],
        development: [],
        deployment: []
      },
      checkpoints: result.checkpoints || [],
      pricingBreakdown,
      passesThreshold: overallScore >= 7
    };
  } catch (error) {
    console.error('Error assessing idea quality:', error);
    throw new Error('Failed to assess idea quality: ' + (error as Error).message);
  }
}

export async function generateProjectBrief(
  ideaTitle: string,
  ideaDescription: string,
  objectives: string[],
  targetAudience?: string,
  budget?: string,
  timeline?: string
): Promise<ProjectBrief> {
  try {
    const prompt = `
      You are a professional project manager and business analyst. Create a comprehensive project brief for the following idea:

      Idea Title: ${ideaTitle}
      Description: ${ideaDescription}
      Objectives: ${objectives.join(', ')}
      ${targetAudience ? `Target Audience: ${targetAudience}` : ''}
      ${budget ? `Budget: ${budget}` : ''}
      ${timeline ? `Timeline: ${timeline}` : ''}

      Create a detailed project brief in JSON format with the following structure:
      {
        "title": "project title",
        "executiveSummary": "brief overview",
        "problemStatement": "problem being solved",
        "proposedSolution": "detailed solution",
        "objectives": ["obj1", "obj2", "obj3"],
        "goals": ["goal1", "goal2", "goal3"],
        "keyMilestones": ["milestone1", "milestone2", "milestone3"],
        "timeline": "project timeline",
        "requiredResources": ["resource1", "resource2", "resource3"],
        "successMetrics": ["metric1", "metric2", "metric3"],
        "riskAssessment": "potential risks and mitigation strategies"
      }
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a professional project manager and business analyst. Create comprehensive, actionable project briefs."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.6,
      max_tokens: 2000
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    
    return {
      title: result.title || ideaTitle,
      executiveSummary: result.executiveSummary || 'Executive summary not available',
      problemStatement: result.problemStatement || 'Problem statement not available',
      proposedSolution: result.proposedSolution || 'Proposed solution not available',
      objectives: result.objectives || objectives,
      goals: result.goals || [],
      keyMilestones: result.keyMilestones || [],
      timeline: result.timeline || timeline || 'Timeline not specified',
      requiredResources: result.requiredResources || [],
      successMetrics: result.successMetrics || [],
      riskAssessment: result.riskAssessment || 'Risk assessment not available'
    };
  } catch (error) {
    console.error('Error generating project brief:', error);
    throw new Error('Failed to generate project brief: ' + (error as Error).message);
  }
}

export async function generateTaskSuggestions(
  projectTitle: string,
  projectDescription: string,
  phase: string,
  userRole: string
): Promise<string[]> {
  try {
    const prompt = `
      You are a project management expert. Generate 3-5 specific, actionable task suggestions for a ${userRole} working on the following project:

      Project: ${projectTitle}
      Description: ${projectDescription}
      Current Phase: ${phase}
      User Role: ${userRole}

      Generate tasks that are:
      - Specific and actionable
      - Appropriate for the user's role
      - Relevant to the current project phase
      - Realistic and achievable

      Return your response as a JSON array of task titles:
      {
        "tasks": ["task1", "task2", "task3", "task4", "task5"]
      }
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a project management expert. Generate specific, actionable task suggestions."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.8,
      max_tokens: 800
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    return result.tasks || [];
  } catch (error) {
    console.error('Error generating task suggestions:', error);
    throw new Error('Failed to generate task suggestions: ' + (error as Error).message);
  }
}
