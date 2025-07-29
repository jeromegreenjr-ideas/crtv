import { storage } from "../storage-v2";
import { 
  InsertProducerSkillAssessment, 
  ProducerSkillAssessment,
  User,
  Task,
  creativeSpecializationEnum,
  producerTierEnum
} from "@shared/schema";
import OpenAI from "openai";

export interface AssessmentMetrics {
  technicalSkill: number;      // 1-10
  creativity: number;           // 1-10
  attentionToDetail: number;    // 1-10
  problemSolving: number;       // 1-10
  industryKnowledge: number;    // 1-10
  overallTier: string;          // 1-5 tier
}

export interface WorkSampleAssessment {
  score: number;
  confidence: number;
  metrics: AssessmentMetrics;
  reasoning: string;
  suggestions: string[];
}

/**
 * Producer Assessment Service
 * Handles skill assessment, tier calculation, and producer-task matching
 */
export class ProducerAssessmentService {
  private openai: OpenAI;

  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  /**
   * Calculate producer tier based on assessment metrics
   * Tier 1: Entry level (avg < 4)
   * Tier 2: Junior (avg 4-5.5)
   * Tier 3: Mid-level (avg 5.5-7)
   * Tier 4: Senior (avg 7-8.5)
   * Tier 5: Expert (avg > 8.5)
   */
  private calculateTier(metrics: AssessmentMetrics): string {
    const scores = [
      metrics.technicalSkill,
      metrics.creativity,
      metrics.attentionToDetail,
      metrics.problemSolving,
      metrics.industryKnowledge
    ];
    
    const avgScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    
    if (avgScore < 4) return "1";
    if (avgScore < 5.5) return "2";
    if (avgScore < 7) return "3";
    if (avgScore < 8.5) return "4";
    return "5";
  }

  /**
   * Assess producer skill based on work samples and experience
   */
  async assessProducerSkill(
    producerId: string,
    specialization: string,
    workSampleUrl?: string,
    workSampleDescription?: string,
    experienceDescription?: string
  ): Promise<WorkSampleAssessment> {
    try {
      // Build assessment prompt
      const prompt = `
You are an expert creative director evaluating a ${specialization} professional's work sample and experience.

Creative Specialization: ${specialization}
Work Sample URL: ${workSampleUrl || "Not provided"}
Work Sample Description: ${workSampleDescription || "Not provided"}
Experience Description: ${experienceDescription || "Not provided"}

Please evaluate this creative professional on the following criteria, providing a score from 1-10 for each:

1. Technical Skill - Proficiency with tools, techniques, and technical execution
2. Creativity - Originality, innovation, and creative problem-solving
3. Attention to Detail - Quality control, precision, and polish
4. Problem Solving - Ability to address challenges and find solutions
5. Industry Knowledge - Understanding of current trends, best practices, and standards

Provide your assessment in JSON format:
{
  "technicalSkill": 7,
  "creativity": 8,
  "attentionToDetail": 9,
  "problemSolving": 7,
  "industryKnowledge": 6,
  "overallScore": 7.4,
  "confidence": 0.85,
  "reasoning": "Detailed explanation of the assessment",
  "suggestions": ["Suggestion 1", "Suggestion 2"]
}

Be thorough but fair in your assessment. Consider the specialization context and industry standards.`;

      const response = await this.openai.chat.completions.create({
        model: "gpt-4",
        messages: [
          {
            role: "system",
            content: "You are an expert creative director with deep knowledge across all creative disciplines. Provide fair, constructive assessments based on industry standards."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.3,
        response_format: { type: "json_object" }
      });

      const assessment = JSON.parse(response.choices[0].message.content || "{}");
      
      // Calculate tier based on metrics
      const metrics: AssessmentMetrics = {
        technicalSkill: assessment.technicalSkill || 5,
        creativity: assessment.creativity || 5,
        attentionToDetail: assessment.attentionToDetail || 5,
        problemSolving: assessment.problemSolving || 5,
        industryKnowledge: assessment.industryKnowledge || 5,
        overallTier: ""
      };
      
      metrics.overallTier = this.calculateTier(metrics);

      return {
        score: assessment.overallScore || 5,
        confidence: assessment.confidence || 0.7,
        metrics,
        reasoning: assessment.reasoning || "Assessment completed",
        suggestions: assessment.suggestions || []
      };
    } catch (error) {
      console.error("Error assessing producer skill:", error);
      // Return default assessment if AI fails
      return {
        score: 5,
        confidence: 0.5,
        metrics: {
          technicalSkill: 5,
          creativity: 5,
          attentionToDetail: 5,
          problemSolving: 5,
          industryKnowledge: 5,
          overallTier: "3"
        },
        reasoning: "Default assessment due to processing error",
        suggestions: ["Please provide more detailed work samples for accurate assessment"]
      };
    }
  }

  /**
   * Create or update producer skill assessment record
   */
  async createSkillAssessment(
    producerId: string,
    specialization: string,
    assessment: WorkSampleAssessment,
    workSampleUrl?: string,
    experienceDescription?: string
  ): Promise<ProducerSkillAssessment> {
    try {
      // Map specialization to skill category
      const skillCategory = this.mapSpecializationToCategory(specialization);
      
      const assessmentData: InsertProducerSkillAssessment = {
        producerId,
        skillCategory,
        creativeSpecialization: specialization as any,
        aiScore: assessment.score.toString(),
        confidenceLevel: assessment.confidence.toString(),
        assessmentReason: assessment.reasoning,
        workSampleUrl,
        experienceDescription,
        aiAssessmentRaw: assessment,
        technicalSkill: assessment.metrics.technicalSkill,
        creativity: assessment.metrics.creativity,
        attentionToDetail: assessment.metrics.attentionToDetail,
        problemSolving: assessment.metrics.problemSolving,
        industryKnowledge: assessment.metrics.industryKnowledge,
        overallTier: assessment.metrics.overallTier as any,
        tasksCompleted: 0,
        averageTaskRating: "0",
        onTimeDeliveryRate: "0",
        revisionRate: "0"
      };

      const result = await storage.createProducerSkillAssessment(assessmentData);
      
      // Update user's skill tier
      await storage.updateUser(producerId, {
        skillTier: assessment.metrics.overallTier as any,
        creativeSpecialization: specialization as any
      });

      return result;
    } catch (error) {
      console.error("Error creating skill assessment:", error);
      throw error;
    }
  }

  /**
   * Map creative specialization to producer category
   */
  private mapSpecializationToCategory(specialization: string): any {
    const categoryMap: Record<string, string> = {
      video_editor: "video_creator",
      graphic_designer: "graphic_designer",
      web_developer: "fullstack_developer",
      copywriter: "copywriter",
      ui_ux_designer: "ux_designer",
      motion_graphics_artist: "video_creator",
      social_media_manager: "social_media_manager",
      content_creator: "content_writer",
      seo_specialist: "seo_specialist",
      brand_strategist: "brand_designer",
      photographer: "photographer",
      audio_engineer: "video_creator",
      "3d_artist": "graphic_designer",
      marketing_analyst: "data_analyst"
    };

    return categoryMap[specialization] || "content_writer";
  }

  /**
   * Calculate producer-task match score
   * Used for intelligent task assignment
   */
  async calculateProducerTaskMatch(
    producer: User,
    task: Task,
    assessment?: ProducerSkillAssessment
  ): Promise<number> {
    let matchScore = 0;
    
    // Base score from skill tier (0-40 points)
    const tierScore = parseInt(producer.skillTier || "3");
    matchScore += tierScore * 8;

    // Task priority bonus (0-20 points)
    if (task.priority === "urgent") matchScore += 20;
    else if (task.priority === "high") matchScore += 15;
    else if (task.priority === "medium") matchScore += 10;
    else matchScore += 5;

    // Specialization match (0-30 points)
    if (producer.creativeSpecialization && task.producerType) {
      const category = this.mapSpecializationToCategory(producer.creativeSpecialization);
      if (category === task.producerType) {
        matchScore += 30;
      } else if (this.areRelatedSkills(category, task.producerType)) {
        matchScore += 15;
      }
    }

    // Performance history (0-10 points)
    if (assessment) {
      const avgTaskRating = parseFloat(assessment.averageTaskRating || "0");
      matchScore += Math.min(avgTaskRating, 10);
    }

    // Workload consideration (reduce score if overloaded)
    const currentWorkload = await storage.getProducerWorkload(producer.id);
    const maxWorkload = producer.maxActiveProjects || 5;
    
    if (currentWorkload >= maxWorkload) {
      matchScore *= 0.5; // Heavily penalize overloaded producers
    } else if (currentWorkload >= maxWorkload * 0.8) {
      matchScore *= 0.8; // Slightly penalize near-capacity producers
    }

    return Math.round(matchScore);
  }

  /**
   * Check if two skills are related
   */
  private areRelatedSkills(skill1: string, skill2: string): boolean {
    const relatedGroups = [
      ["ux_designer", "graphic_designer", "brand_designer"],
      ["frontend_developer", "backend_developer", "fullstack_developer"],
      ["content_writer", "copywriter", "social_media_manager"],
      ["video_creator", "photographer"],
      ["marketing_strategist", "data_analyst", "seo_specialist"]
    ];

    for (const group of relatedGroups) {
      if (group.includes(skill1) && group.includes(skill2)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Update producer performance metrics after task completion
   */
  async updatePerformanceMetrics(
    producerId: string,
    taskId: number,
    rating: number,
    onTime: boolean,
    hadRevisions: boolean
  ): Promise<void> {
    try {
      const assessments = await storage.getProducerSkillAssessments(producerId);
      if (assessments.length === 0) return;

      const assessment = assessments[0];
      const currentTasks = assessment.tasksCompleted || 0;
      const currentAvgRating = parseFloat(assessment.averageTaskRating || "0");
      const currentOnTimeRate = parseFloat(assessment.onTimeDeliveryRate || "0");
      const currentRevisionRate = parseFloat(assessment.revisionRate || "0");

      // Calculate new metrics
      const newTaskCount = currentTasks + 1;
      const newAvgRating = ((currentAvgRating * currentTasks) + rating) / newTaskCount;
      const newOnTimeRate = ((currentOnTimeRate * currentTasks) + (onTime ? 1 : 0)) / newTaskCount;
      const newRevisionRate = ((currentRevisionRate * currentTasks) + (hadRevisions ? 1 : 0)) / newTaskCount;

      // Update assessment
      await storage.updateProducerSkillAssessment(assessment.id, {
        tasksCompleted: newTaskCount,
        averageTaskRating: newAvgRating.toFixed(2),
        onTimeDeliveryRate: newOnTimeRate.toFixed(2),
        revisionRate: newRevisionRate.toFixed(2)
      });

      // Recalculate tier if significant change
      if (newTaskCount % 5 === 0) { // Every 5 tasks
        const newMetrics: AssessmentMetrics = {
          technicalSkill: assessment.technicalSkill || 5,
          creativity: assessment.creativity || 5,
          attentionToDetail: assessment.attentionToDetail || 5,
          problemSolving: assessment.problemSolving || 5,
          industryKnowledge: assessment.industryKnowledge || 5,
          overallTier: ""
        };

        // Adjust metrics based on performance
        if (newAvgRating > 8) {
          newMetrics.technicalSkill = Math.min(10, newMetrics.technicalSkill + 1);
          newMetrics.attentionToDetail = Math.min(10, newMetrics.attentionToDetail + 1);
        }
        if (newOnTimeRate > 0.9) {
          newMetrics.problemSolving = Math.min(10, newMetrics.problemSolving + 1);
        }
        if (newRevisionRate < 0.2) {
          newMetrics.attentionToDetail = Math.min(10, newMetrics.attentionToDetail + 1);
        }

        const newTier = this.calculateTier(newMetrics);
        if (newTier !== assessment.overallTier) {
          await storage.updateUser(producerId, { skillTier: newTier as any });
          await storage.updateProducerSkillAssessment(assessment.id, { overallTier: newTier as any });
        }
      }
    } catch (error) {
      console.error("Error updating performance metrics:", error);
    }
  }
}

export const producerAssessmentService = new ProducerAssessmentService();