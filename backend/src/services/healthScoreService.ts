import db from '../database/connection';
import { logger } from '../app';
import { healthScoreConfig, calculateHealthLevel } from '../config/healthScore';

export interface HealthScoreBreakdown {
  totalScore: number;
  healthLevel: 'green' | 'yellow' | 'red';
  breakdown: {
    moduleStatus: { score: number; weight: number; weightedScore: number };
    usageTrend: { score: number; weight: number; weightedScore: number };
    issueStatus: { score: number; weight: number; weightedScore: number };
    operationActivity: { score: number; weight: number; weightedScore: number };
  };
}

export class HealthScoreService {
  /**
   * 计算单个医院的健康度
   */
  async calculateHospitalHealth(hospitalId: string): Promise<HealthScoreBreakdown> {
    // 1. 计算模块运营状态得分
    const moduleStatusScore = await this.calculateModuleStatusScore(hospitalId);

    // 2. 计算使用量趋势得分
    const usageTrendScore = await this.calculateUsageTrendScore(hospitalId);

    // 3. 计算问题状态得分
    const issueStatusScore = await this.calculateIssueStatusScore(hospitalId);

    // 4. 计算运营活跃度得分
    const operationActivityScore = await this.calculateOperationActivityScore(hospitalId);

    // 计算加权总分
    const weights = healthScoreConfig.weights;
    const breakdown = {
      moduleStatus: {
        score: moduleStatusScore,
        weight: weights.moduleStatus,
        weightedScore: (moduleStatusScore * weights.moduleStatus) / 100,
      },
      usageTrend: {
        score: usageTrendScore,
        weight: weights.usageTrend,
        weightedScore: (usageTrendScore * weights.usageTrend) / 100,
      },
      issueStatus: {
        score: issueStatusScore,
        weight: weights.issueStatus,
        weightedScore: (issueStatusScore * weights.issueStatus) / 100,
      },
      operationActivity: {
        score: operationActivityScore,
        weight: weights.operationActivity,
        weightedScore: (operationActivityScore * weights.operationActivity) / 100,
      },
    };

    const totalScore = Math.round(
      breakdown.moduleStatus.weightedScore +
        breakdown.usageTrend.weightedScore +
        breakdown.issueStatus.weightedScore +
        breakdown.operationActivity.weightedScore
    );

    const healthLevel = calculateHealthLevel(totalScore);

    return {
      totalScore,
      healthLevel,
      breakdown,
    };
  }

  /**
   * 计算模块运营状态得分 (0-100)
   */
  private async calculateModuleStatusScore(hospitalId: string): Promise<number> {
    const modules = await db('modules')
      .where('hospital_id', hospitalId)
      .select('status');

    if (modules.length === 0) return 0;

    const scores = modules.map((m) => healthScoreConfig.moduleStatusScores[m.status] || 0);
    const avgScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    return Math.round(avgScore);
  }

  /**
   * 计算使用量趋势得分 (0-100)
   */
  private async calculateUsageTrendScore(hospitalId: string): Promise<number> {
    const today = new Date();
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);
    const fourteenDaysAgo = new Date(today);
    fourteenDaysAgo.setDate(today.getDate() - 14);

    const recentUsage = await db('operational_data')
      .where('hospital_id', hospitalId)
      .whereBetween('date', [sevenDaysAgo.toISOString().split('T')[0], today.toISOString().split('T')[0]])
      .sum('yesterday_usage as total')
      .first();

    const previousUsage = await db('operational_data')
      .where('hospital_id', hospitalId)
      .whereBetween('date', [fourteenDaysAgo.toISOString().split('T')[0], sevenDaysAgo.toISOString().split('T')[0]])
      .sum('yesterday_usage as total')
      .first();

    const recent = Number(recentUsage?.total) || 0;
    const previous = Number(previousUsage?.total) || 0;

    if (recent === 0 && previous === 0) return 50;
    if (previous === 0 && recent > 0) return 80;

    const growthRate = ((recent - previous) / previous) * 100;

    if (growthRate >= 20) return 100;
    if (growthRate >= 10) return 90;
    if (growthRate >= 0) return 80;
    if (growthRate >= -10) return 60;
    if (growthRate >= -20) return 40;
    if (growthRate >= -30) return 20;
    return 10;
  }

  /**
   * 计算问题状态得分 (0-100)
   */
  private async calculateIssueStatusScore(hospitalId: string): Promise<number> {
    const bugs = await db('bugs')
      .where('hospital_id', hospitalId)
      .whereIn('status', ['open', 'in_progress'])
      .select('priority');

    if (bugs.length === 0) return 100;

    const weightedIssues = bugs.reduce((sum, bug) => {
      if (bug.priority === 'high') return sum + 3;
      if (bug.priority === 'medium') return sum + 2;
      return sum + 1;
    }, 0);

    if (weightedIssues <= 2) return 90;
    if (weightedIssues <= 5) return 70;
    if (weightedIssues <= 10) return 50;
    if (weightedIssues <= 15) return 30;
    return 10;
  }

  /**
   * 计算运营活跃度得分 (0-100)
   */
  private async calculateOperationActivityScore(hospitalId: string): Promise<number> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const logs = await db('operation_logs')
      .where('hospital_id', hospitalId)
      .where('created_at', '>=', thirtyDaysAgo.toISOString())
      .count('* as count')
      .first();

    const logCount = Number(logs?.count) || 0;

    if (logCount >= 20) return 100;
    if (logCount >= 15) return 90;
    if (logCount >= 10) return 80;
    if (logCount >= 5) return 60;
    if (logCount >= 2) return 40;
    if (logCount >= 1) return 20;
    return 0;
  }

  /**
   * 批量更新所有医院的健康度
   */
  async updateAllHospitalsHealth(): Promise<{
    updated: number;
    failed: number;
    results: Array<{ hospitalId: string; healthLevel: string; score: number }>;
  }> {
    const hospitals = await db('hospitals').select('id', 'name');
    const results: Array<{ hospitalId: string; healthLevel: string; score: number }> = [];
    let updated = 0;
    let failed = 0;

    for (const hospital of hospitals) {
      try {
        const healthData = await this.calculateHospitalHealth(hospital.id);

        await db('hospitals').where('id', hospital.id).update({
          health_level: healthData.healthLevel,
          health_score: healthData.totalScore,
          updated_at: new Date(),
        });

        results.push({
          hospitalId: hospital.id,
          healthLevel: healthData.healthLevel,
          score: healthData.totalScore,
        });

        updated++;
        logger.info(`Updated health for hospital ${hospital.name}: ${healthData.healthLevel} (${healthData.totalScore})`);
      } catch (error) {
        failed++;
        logger.error(`Failed to update health for hospital ${hospital.name}:`, error);
      }
    }

    return { updated, failed, results };
  }
}

export const healthScoreService = new HealthScoreService();
