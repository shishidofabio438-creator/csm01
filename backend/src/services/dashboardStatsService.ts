import db from '../database/connection';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../app';

/**
 * 数据看板统计服务
 * 用于生成和更新数据看板所需的统计数据
 */
export class DashboardStatsService {
  /**
   * 更新指定医院指定模块的周统计数据
   */
  async updateModuleStats(
    hospitalId: string,
    moduleName: string,
    year: number,
    weekNumber: number
  ): Promise<void> {
    try {
      // 获取当周数据
      const weeklyData = await db('module_data')
        .where('hospital_id', hospitalId)
        .where('module_name', moduleName)
        .where('data_type', 'weekly')
        .where('year', year)
        .where('week_number', weekNumber)
        .first();

      if (!weeklyData) {
        return;
      }

      const data = typeof weeklyData.data === 'string'
        ? JSON.parse(weeklyData.data)
        : weeklyData.data;

      // 获取上周数据用于计算环比
      const prevWeekNumber = weekNumber === 1 ? 52 : weekNumber - 1;
      const prevYear = weekNumber === 1 ? year - 1 : year;

      const prevWeeklyData = await db('module_data')
        .where('hospital_id', hospitalId)
        .where('module_name', moduleName)
        .where('data_type', 'weekly')
        .where('year', prevYear)
        .where('week_number', prevWeekNumber)
        .first();

      const prevData = prevWeeklyData
        ? (typeof prevWeeklyData.data === 'string' ? JSON.parse(prevWeeklyData.data) : prevWeeklyData.data)
        : null;

      // 根据模块类型提取关键指标
      const stats = this.extractModuleStats(moduleName, data, prevData);

      // 更新或插入统计数据
      const existing = await db('module_dashboard_stats')
        .where('hospital_id', hospitalId)
        .where('module_name', moduleName)
        .where('year', year)
        .where('week_number', weekNumber)
        .first();

      if (existing) {
        await db('module_dashboard_stats')
          .where('id', existing.id)
          .update({
            ...stats,
            updated_at: new Date(),
          });
      } else {
        await db('module_dashboard_stats').insert({
          id: uuidv4(),
          hospital_id: hospitalId,
          module_name: moduleName,
          year,
          week_number: weekNumber,
          ...stats,
        });
      }

      logger.info(`Dashboard stats updated: ${hospitalId}/${moduleName}/${year}W${weekNumber}`);
    } catch (error) {
      logger.error('Failed to update dashboard stats:', error);
      throw error;
    }
  }

  /**
   * 根据模块类型提取关键统计指标
   */
  private extractModuleStats(
    moduleName: string,
    data: Record<string, any>,
    prevData: Record<string, any> | null
  ): {
    usage_rate: number | null;
    completion_rate: number | null;
    total_count: number | null;
    success_count: number | null;
    usage_rate_change: number | null;
    completion_rate_change: number | null;
  } {
    let usageRate: number | null = null;
    let completionRate: number | null = null;
    let totalCount: number | null = null;
    let successCount: number | null = null;

    // 根据不同模块提取对应的指标
    switch (moduleName) {
      case '预问诊':
        usageRate = data.usage_rate ?? null;
        completionRate = data.completion_rate ?? null;
        totalCount = data.department_clicks ?? null;
        successCount = data.completed_count ?? null;
        break;

      case '分导诊':
        usageRate = data.usage_rate ?? data.total_usage_rate ?? null;
        completionRate = data.completion_rate ?? null;
        totalCount = data.total_usage ?? data.usage_count ?? null;
        successCount = data.department_recommend_count ?? null;
        break;

      case '智慧检验':
        usageRate = data.ai_interpretation_rate ?? null;
        completionRate = data.referral_rate ?? null;
        totalCount = data.usage_count ?? null;
        successCount = data.ai_interpretation_count ?? null;
        break;

      case '门诊病历生成':
        usageRate = data.record_usage_rate ?? null;
        totalCount = data.record_usage_count ?? null;
        break;

      case '住院病历质控':
        usageRate = data.doctor_usage_rate ?? null;
        completionRate = data.admission_record_rate ?? null;
        totalCount = data.admission_record_usage ?? null;
        successCount = data.doctor_usage_count ?? null;
        break;

      case '病情分析':
        totalCount = (data.disease_analysis_count ?? 0) +
          (data.medication_record_count ?? 0) +
          (data.surgery_record_count ?? 0);
        break;

      case '住院病历生成':
        usageRate = data.doctor_usage_rate ?? null;
        totalCount = data.record_generation_count ?? null;
        successCount = data.doctor_usage_count ?? null;
        break;

      case 'AI总检':
        usageRate = data.usage_rate ?? null;
        completionRate = data.completion_rate ?? null;
        totalCount = data.total_exam_count ?? null;
        successCount = data.ai_exam_count ?? null;
        break;

      default:
        // 尝试通用字段
        usageRate = data.usage_rate ?? null;
        completionRate = data.completion_rate ?? null;
    }

    // 计算环比变化
    let usageRateChange: number | null = null;
    let completionRateChange: number | null = null;

    if (prevData) {
      const prevUsageRate = this.extractModuleStats(moduleName, prevData, null).usage_rate;
      const prevCompletionRate = this.extractModuleStats(moduleName, prevData, null).completion_rate;

      if (usageRate !== null && prevUsageRate !== null && prevUsageRate !== 0) {
        usageRateChange = ((usageRate - prevUsageRate) / prevUsageRate) * 100;
      }

      if (completionRate !== null && prevCompletionRate !== null && prevCompletionRate !== 0) {
        completionRateChange = ((completionRate - prevCompletionRate) / prevCompletionRate) * 100;
      }
    }

    return {
      usage_rate: usageRate,
      completion_rate: completionRate,
      total_count: totalCount,
      success_count: successCount,
      usage_rate_change: usageRateChange,
      completion_rate_change: completionRateChange,
    };
  }

  /**
   * 批量更新所有医院所有模块的统计数据
   */
  async updateAllStats(year: number, weekNumber: number): Promise<void> {
    const weeklyDataList = await db('module_data')
      .where('data_type', 'weekly')
      .where('year', year)
      .where('week_number', weekNumber);

    for (const data of weeklyDataList) {
      await this.updateModuleStats(data.hospital_id, data.module_name, year, weekNumber);
    }

    logger.info(`All dashboard stats updated for ${year}W${weekNumber}`);
  }

  /**
   * 获取数据看板汇总数据
   */
  async getDashboardSummary(options: {
    year?: number;
    weekNumber?: number;
    moduleName?: string;
    hospitalId?: string;
  } = {}): Promise<any[]> {
    let query = db('module_dashboard_stats')
      .select(
        'module_dashboard_stats.*',
        'hospitals.name as hospital_name',
        'hospitals.province',
        'hospitals.region'
      )
      .leftJoin('hospitals', 'module_dashboard_stats.hospital_id', 'hospitals.id');

    if (options.year) {
      query = query.where('module_dashboard_stats.year', options.year);
    }
    if (options.weekNumber) {
      query = query.where('module_dashboard_stats.week_number', options.weekNumber);
    }
    if (options.moduleName) {
      query = query.where('module_dashboard_stats.module_name', options.moduleName);
    }
    if (options.hospitalId) {
      query = query.where('module_dashboard_stats.hospital_id', options.hospitalId);
    }

    return query.orderBy([
      { column: 'module_dashboard_stats.year', order: 'desc' },
      { column: 'module_dashboard_stats.week_number', order: 'desc' },
      { column: 'hospitals.name' },
      { column: 'module_dashboard_stats.module_name' },
    ]);
  }

  /**
   * 获取模块使用率趋势数据
   */
  async getUsageTrend(options: {
    moduleName: string;
    hospitalId?: string;
    weeks?: number;
  }): Promise<any[]> {
    const { moduleName, hospitalId, weeks = 12 } = options;

    let query = db('module_dashboard_stats')
      .select(
        'year',
        'week_number',
        db.raw('AVG(usage_rate) as avg_usage_rate'),
        db.raw('AVG(completion_rate) as avg_completion_rate'),
        db.raw('SUM(total_count) as total_count'),
        db.raw('COUNT(DISTINCT hospital_id) as hospital_count')
      )
      .where('module_name', moduleName)
      .groupBy('year', 'week_number')
      .orderBy([
        { column: 'year', order: 'desc' },
        { column: 'week_number', order: 'desc' },
      ])
      .limit(weeks);

    if (hospitalId) {
      query = query.where('hospital_id', hospitalId);
    }

    return query;
  }

  /**
   * 获取医院模块对比数据
   */
  async getHospitalComparison(options: {
    moduleName: string;
    year: number;
    weekNumber: number;
  }): Promise<any[]> {
    const { moduleName, year, weekNumber } = options;

    return db('module_dashboard_stats')
      .select(
        'hospitals.id as hospital_id',
        'hospitals.name as hospital_name',
        'hospitals.province',
        'hospitals.region',
        'module_dashboard_stats.usage_rate',
        'module_dashboard_stats.completion_rate',
        'module_dashboard_stats.total_count',
        'module_dashboard_stats.usage_rate_change'
      )
      .leftJoin('hospitals', 'module_dashboard_stats.hospital_id', 'hospitals.id')
      .where('module_dashboard_stats.module_name', moduleName)
      .where('module_dashboard_stats.year', year)
      .where('module_dashboard_stats.week_number', weekNumber)
      .orderBy('module_dashboard_stats.usage_rate', 'desc');
  }
}

export const dashboardStatsService = new DashboardStatsService();
