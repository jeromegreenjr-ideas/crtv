/**
 * Assessment Analytics Service
 * Tracks assessment performance and provides insights for algorithm improvement
 */

interface AssessmentMetrics {
  id: string;
  timestamp: Date;
  specialization: string;
  experienceLength: number;
  portfolioLinksCount: number;
  processingTimeMs: number;
  overallScore: number;
  confidenceLevel: number;
  webScrapingSuccess: boolean;
  userFeedback?: {
    accuracy: number; // 1-5 scale
    relevance: number; // 1-5 scale
    completeness: number; // 1-5 scale
    comments?: string;
  };
  algorithmVersion: string;
}

class AssessmentAnalyticsService {
  private metrics: AssessmentMetrics[] = [];
  private readonly currentVersion = "v1.2.0"; // Track algorithm versions

  /**
   * Record assessment execution metrics
   */
  recordAssessment(data: {
    specialization: string;
    experienceLength: number;
    portfolioLinksCount: number;
    processingTimeMs: number;
    overallScore: number;
    confidenceLevel: number;
    webScrapingSuccess: boolean;
  }): string {
    const assessmentId = `assess_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const metrics: AssessmentMetrics = {
      id: assessmentId,
      timestamp: new Date(),
      algorithmVersion: this.currentVersion,
      ...data
    };

    this.metrics.push(metrics);
    
    // Log for monitoring
    console.log(`Assessment recorded: ${assessmentId} | Score: ${data.overallScore} | Specialization: ${data.specialization}`);
    
    return assessmentId;
  }

  /**
   * Record user feedback for assessment quality
   */
  recordFeedback(assessmentId: string, feedback: {
    accuracy: number;
    relevance: number;
    completeness: number;
    comments?: string;
  }): void {
    const assessment = this.metrics.find(m => m.id === assessmentId);
    if (assessment) {
      assessment.userFeedback = feedback;
      console.log(`Feedback recorded for ${assessmentId}: Accuracy ${feedback.accuracy}/5`);
    }
  }

  /**
   * Get performance analytics for algorithm improvement
   */
  getPerformanceInsights(): {
    totalAssessments: number;
    averageScore: number;
    averageConfidence: number;
    portfolioImpact: {
      withPortfolio: { count: number; avgScore: number; avgConfidence: number };
      withoutPortfolio: { count: number; avgScore: number; avgConfidence: number };
    };
    specializationStats: Record<string, { count: number; avgScore: number }>;
    feedbackStats: {
      averageAccuracy: number;
      averageRelevance: number;
      averageCompleteness: number;
      responseRate: number;
    };
    algorithmVersions: Record<string, number>;
  } {
    const total = this.metrics.length;
    if (total === 0) {
      return this.getEmptyInsights();
    }

    // Calculate basic stats
    const avgScore = this.metrics.reduce((sum, m) => sum + m.overallScore, 0) / total;
    const avgConfidence = this.metrics.reduce((sum, m) => sum + m.confidenceLevel, 0) / total;

    // Portfolio impact analysis
    const withPortfolio = this.metrics.filter(m => m.portfolioLinksCount > 0);
    const withoutPortfolio = this.metrics.filter(m => m.portfolioLinksCount === 0);

    // Specialization breakdown
    const specializationStats: Record<string, { count: number; avgScore: number }> = {};
    this.metrics.forEach(m => {
      if (!specializationStats[m.specialization]) {
        specializationStats[m.specialization] = { count: 0, avgScore: 0 };
      }
      specializationStats[m.specialization].count++;
      specializationStats[m.specialization].avgScore += m.overallScore;
    });

    Object.keys(specializationStats).forEach(spec => {
      specializationStats[spec].avgScore /= specializationStats[spec].count;
    });

    // Feedback analysis
    const withFeedback = this.metrics.filter(m => m.userFeedback);
    const feedbackStats = {
      averageAccuracy: withFeedback.length > 0 ? 
        withFeedback.reduce((sum, m) => sum + (m.userFeedback?.accuracy || 0), 0) / withFeedback.length : 0,
      averageRelevance: withFeedback.length > 0 ? 
        withFeedback.reduce((sum, m) => sum + (m.userFeedback?.relevance || 0), 0) / withFeedback.length : 0,
      averageCompleteness: withFeedback.length > 0 ? 
        withFeedback.reduce((sum, m) => sum + (m.userFeedback?.completeness || 0), 0) / withFeedback.length : 0,
      responseRate: withFeedback.length / total
    };

    // Algorithm version tracking
    const algorithmVersions: Record<string, number> = {};
    this.metrics.forEach(m => {
      algorithmVersions[m.algorithmVersion] = (algorithmVersions[m.algorithmVersion] || 0) + 1;
    });

    return {
      totalAssessments: total,
      averageScore: Number(avgScore.toFixed(2)),
      averageConfidence: Number(avgConfidence.toFixed(2)),
      portfolioImpact: {
        withPortfolio: {
          count: withPortfolio.length,
          avgScore: withPortfolio.length > 0 ? 
            Number((withPortfolio.reduce((sum, m) => sum + m.overallScore, 0) / withPortfolio.length).toFixed(2)) : 0,
          avgConfidence: withPortfolio.length > 0 ? 
            Number((withPortfolio.reduce((sum, m) => sum + m.confidenceLevel, 0) / withPortfolio.length).toFixed(2)) : 0
        },
        withoutPortfolio: {
          count: withoutPortfolio.length,
          avgScore: withoutPortfolio.length > 0 ? 
            Number((withoutPortfolio.reduce((sum, m) => sum + m.overallScore, 0) / withoutPortfolio.length).toFixed(2)) : 0,
          avgConfidence: withoutPortfolio.length > 0 ? 
            Number((withoutPortfolio.reduce((sum, m) => sum + m.confidenceLevel, 0) / withoutPortfolio.length).toFixed(2)) : 0
        }
      },
      specializationStats,
      feedbackStats,
      algorithmVersions
    };
  }

  private getEmptyInsights() {
    return {
      totalAssessments: 0,
      averageScore: 0,
      averageConfidence: 0,
      portfolioImpact: {
        withPortfolio: { count: 0, avgScore: 0, avgConfidence: 0 },
        withoutPortfolio: { count: 0, avgScore: 0, avgConfidence: 0 }
      },
      specializationStats: {},
      feedbackStats: {
        averageAccuracy: 0,
        averageRelevance: 0,
        averageCompleteness: 0,
        responseRate: 0
      },
      algorithmVersions: {}
    };
  }

  /**
   * Get recommendations for algorithm improvements
   */
  getImprovementRecommendations(): string[] {
    const insights = this.getPerformanceInsights();
    const recommendations: string[] = [];

    // Portfolio impact analysis
    if (insights.portfolioImpact.withPortfolio.count > 0 && insights.portfolioImpact.withoutPortfolio.count > 0) {
      const scoreDiff = insights.portfolioImpact.withPortfolio.avgScore - insights.portfolioImpact.withoutPortfolio.avgScore;
      if (scoreDiff > 1.0) {
        recommendations.push(`Portfolio links significantly improve assessment accuracy (${scoreDiff.toFixed(1)} point improvement). Encourage more users to provide portfolio links.`);
      }
    }

    // Feedback quality analysis
    if (insights.feedbackStats.averageAccuracy < 3.5 && insights.feedbackStats.responseRate > 0.1) {
      recommendations.push("User feedback indicates accuracy concerns. Consider refining assessment criteria or adding more specialized evaluations.");
    }

    // Specialization analysis
    const lowPerformingSpecs = Object.entries(insights.specializationStats)
      .filter(([_, stats]) => stats.avgScore < 5.5 && stats.count >= 3)
      .map(([spec]) => spec);
    
    if (lowPerformingSpecs.length > 0) {
      recommendations.push(`Consider improving assessment algorithms for: ${lowPerformingSpecs.join(', ')}`);
    }

    return recommendations;
  }
}

export const assessmentAnalytics = new AssessmentAnalyticsService();