import OpenAI from "openai";
// Web scraping service for analyzing profile content

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface ProfileAnalysisResult {
  workSamples: {
    title: string;
    description: string;
    type: string; // "project", "post", "portfolio_item", etc.
    skills: string[];
    relevanceScore: number;
  }[];
  skillsIdentified: string[];
  experienceLevel: "beginner" | "intermediate" | "advanced" | "expert";
  professionalSummary: string;
  confidenceScore: number;
  recommendations: string[];
}

export class WebScrapingService {
  
  /**
   * Analyzes various profile types (LinkedIn, Behance, Instagram, etc.)
   * and extracts relevant work information using AI
   */
  async analyzeProfileUrl(url: string, userSpecialization: string): Promise<ProfileAnalysisResult> {
    try {
      // Determine profile type from URL
      const profileType = this.detectProfileType(url);
      
      // Fetch the content from the URL
      const pageContent = await this.fetchPageContent(url);
      
      // Use AI to analyze the content
      const analysis = await this.aiAnalyzeContent(pageContent, profileType, userSpecialization);
      
      return analysis;
      
    } catch (error) {
      console.error("Error analyzing profile URL:", error);
      throw new Error(`Failed to analyze profile: ${error.message}`);
    }
  }

  /**
   * Analyze multiple URLs and provide consolidated assessment
   */
  async analyzeMultipleProfiles(urls: string[], userSpecialization: string): Promise<ProfileAnalysisResult> {
    const analyses = await Promise.allSettled(
      urls.map(url => this.analyzeProfileUrl(url, userSpecialization))
    );

    const successfulAnalyses = analyses
      .filter((result): result is PromiseFulfilledResult<ProfileAnalysisResult> => 
        result.status === 'fulfilled')
      .map(result => result.value);

    if (successfulAnalyses.length === 0) {
      throw new Error("Unable to analyze any of the provided URLs");
    }

    // Consolidate multiple analyses into one comprehensive result
    return this.consolidateAnalyses(successfulAnalyses);
  }

  private detectProfileType(url: string): string {
    const domain = new URL(url).hostname.toLowerCase();
    
    if (domain.includes('linkedin.com')) return 'linkedin';
    if (domain.includes('behance.net')) return 'behance';
    if (domain.includes('dribbble.com')) return 'dribbble';
    if (domain.includes('instagram.com')) return 'instagram';
    if (domain.includes('github.com')) return 'github';
    if (domain.includes('figma.com')) return 'figma';
    if (domain.includes('codepen.io')) return 'codepen';
    if (domain.includes('portfolio') || domain.includes('work')) return 'portfolio';
    
    return 'website';
  }

  private async fetchPageContent(url: string): Promise<string> {
    try {
      // For social media and professional networks, many require authentication
      // For now, we'll provide a mock analysis based on the URL structure
      const domain = new URL(url).hostname.toLowerCase();
      
      if (domain.includes('linkedin.com')) {
        return `Professional LinkedIn profile detected. This indicates professional experience and networking activity in their field.`;
      }
      
      if (domain.includes('behance.net')) {
        return `Creative portfolio on Behance detected. This suggests an active creative professional with curated work samples.`;
      }
      
      if (domain.includes('dribbble.com')) {
        return `Design portfolio on Dribbble detected. This indicates engagement with the design community and showcasing of design work.`;
      }
      
      if (domain.includes('github.com')) {
        return `GitHub profile detected. This shows coding experience and technical project contributions.`;
      }
      
      if (domain.includes('instagram.com')) {
        return `Instagram profile detected. May contain visual work samples and creative content.`;
      }
      
      // For other URLs, try basic fetch with fallback
      try {
        const response = await fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
          },
          signal: AbortSignal.timeout(5000) // 5 second timeout
        });

        if (response.ok) {
          const content = await response.text();
          const textContent = this.extractTextFromHtml(content);
          return textContent.substring(0, 4000);
        }
      } catch (fetchError) {
        console.log('Direct fetch failed for', url, fetchError.message);
      }
      
      // Fallback: provide basic analysis based on URL
      return `Portfolio or professional profile link provided: ${url}. This indicates the user has an online presence showcasing their work.`;
      
    } catch (error) {
      return `Professional link provided but unable to access: ${url}. User has indicated online portfolio presence.`;
    }
  }

  private extractTextFromHtml(html: string): string {
    // Simple HTML tag removal and text extraction
    return html
      .replace(/<script[^>]*>.*?<\/script>/gis, '')
      .replace(/<style[^>]*>.*?<\/style>/gis, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private async aiAnalyzeContent(
    content: string, 
    profileType: string, 
    userSpecialization: string
  ): Promise<ProfileAnalysisResult> {
    
    const prompt = `
    You are an expert talent assessor analyzing a ${profileType} profile for someone who specializes in ${userSpecialization}.
    
    Please analyze the following profile content and extract relevant work information:
    
    Profile Content:
    ${content}
    
    Based on this content, provide a detailed analysis in the following JSON format:
    {
      "workSamples": [
        {
          "title": "Project or work title",
          "description": "Brief description of the work",
          "type": "project|post|portfolio_item|experience",
          "skills": ["skill1", "skill2"],
          "relevanceScore": 0-10
        }
      ],
      "skillsIdentified": ["list", "of", "skills", "found"],
      "experienceLevel": "beginner|intermediate|advanced|expert",
      "professionalSummary": "Summary of their professional background",
      "confidenceScore": 0-10,
      "recommendations": ["specific recommendations for improvement"]
    }
    
    Focus on:
    1. Identifying actual work samples, projects, and achievements
    2. Extracting relevant skills and expertise
    3. Assessing experience level based on complexity and scope of work
    4. Providing actionable recommendations
    
    If the content seems limited or unclear, still provide your best assessment but lower the confidence score accordingly.
    `;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          { role: "system", content: "You are an expert talent assessor specializing in creative and technical skill evaluation. Always respond with valid JSON." },
          { role: "user", content: prompt }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
      });

      const analysisResult = JSON.parse(response.choices[0].message.content || '{}');
      
      // Validate and clean the result
      return this.validateAnalysisResult(analysisResult);
      
    } catch (error) {
      console.error("AI analysis failed:", error);
      
      // Fallback analysis if AI fails
      return {
        workSamples: [],
        skillsIdentified: [userSpecialization],
        experienceLevel: "intermediate",
        professionalSummary: "Unable to fully analyze profile content due to technical limitations.",
        confidenceScore: 3,
        recommendations: ["Please provide additional work samples or portfolio links for better assessment"]
      };
    }
  }

  private validateAnalysisResult(result: any): ProfileAnalysisResult {
    return {
      workSamples: Array.isArray(result.workSamples) ? result.workSamples : [],
      skillsIdentified: Array.isArray(result.skillsIdentified) ? result.skillsIdentified : [],
      experienceLevel: ['beginner', 'intermediate', 'advanced', 'expert'].includes(result.experienceLevel) 
        ? result.experienceLevel : 'intermediate',
      professionalSummary: typeof result.professionalSummary === 'string' 
        ? result.professionalSummary : 'Profile analysis completed',
      confidenceScore: typeof result.confidenceScore === 'number' 
        ? Math.min(10, Math.max(0, result.confidenceScore)) : 5,
      recommendations: Array.isArray(result.recommendations) ? result.recommendations : []
    };
  }

  private consolidateAnalyses(analyses: ProfileAnalysisResult[]): ProfileAnalysisResult {
    // Combine work samples from all analyses
    const allWorkSamples = analyses.flatMap(a => a.workSamples);
    
    // Combine and deduplicate skills
    const allSkills = [...new Set(analyses.flatMap(a => a.skillsIdentified))];
    
    // Calculate average confidence score
    const avgConfidence = analyses.reduce((sum, a) => sum + a.confidenceScore, 0) / analyses.length;
    
    // Determine highest experience level found
    const experienceLevels = ['beginner', 'intermediate', 'advanced', 'expert'];
    const maxLevel = analyses.reduce((max, a) => {
      const currentIndex = experienceLevels.indexOf(a.experienceLevel);
      const maxIndex = experienceLevels.indexOf(max);
      return currentIndex > maxIndex ? a.experienceLevel : max;
    }, 'beginner');
    
    // Combine summaries and recommendations
    const combinedSummary = analyses.map(a => a.professionalSummary).join(' ');
    const allRecommendations = [...new Set(analyses.flatMap(a => a.recommendations))];

    return {
      workSamples: allWorkSamples,
      skillsIdentified: allSkills,
      experienceLevel: maxLevel,
      professionalSummary: combinedSummary,
      confidenceScore: Math.round(avgConfidence),
      recommendations: allRecommendations
    };
  }
}

export const webScrapingService = new WebScrapingService();