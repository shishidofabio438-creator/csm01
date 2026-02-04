import db from '../database/connection';
import { logger } from '../app';

export class DashboardService {
  /**
   * 获取仪表板统计数据
   */
  async getDashboardStats(): Promise<{
    totalHospitals: number;
    totalModules: number;
    verifiedHospitals: number;
    operatingModules: number;
    totalBugs: number;
    openBugs: number;
    totalFAQs: number;
    publishedFAQs: number;
  }> {
    const totalHospitals = await db('hospitals').count('* as count').first();
    const totalModules = await db('modules').count('* as count').first();
    const verifiedHospitals = await db('hospitals')
      .join('modules', 'hospitals.id', 'modules.hospital_id')
      .where('modules.acceptance_status', 'accepted')
      .countDistinct('hospitals.id as count')
      .first();
    const operatingModules = await db('modules')
      .where('status', '运营中')
      .count('* as count')
      .first();
    const totalBugs = await db('bugs').count('* as count').first();
    const openBugs = await db('bugs').where('status', 'open').count('* as count').first();
    const totalFAQs = await db('faqs').count('* as count').first();
    const publishedFAQs = await db('faqs').where('status', 'published').count('* as count').first();

    return {
      totalHospitals: Number(totalHospitals?.count) || 0,
      totalModules: Number(totalModules?.count) || 0,
      verifiedHospitals: Number(verifiedHospitals?.count) || 0,
      operatingModules: Number(operatingModules?.count) || 0,
      totalBugs: Number(totalBugs?.count) || 0,
      openBugs: Number(openBugs?.count) || 0,
      totalFAQs: Number(totalFAQs?.count) || 0,
      publishedFAQs: Number(publishedFAQs?.count) || 0,
    };
  }

  /**
   * 获取医院统计
   */
  async getHospitalStats(): Promise<
    Array<{
      id: string;
      name: string;
      region: string;
      module_count: number;
      accepted_modules: number;
      operating_modules: number;
      health_level: string;
    }>
  > {
    const stats = await db('hospitals')
      .select(
        'hospitals.id',
        'hospitals.name',
        'hospitals.region',
        'hospitals.health_level',
        db.raw('COUNT(DISTINCT modules.id) as module_count'),
        db.raw(
          "COUNT(DISTINCT CASE WHEN modules.acceptance_status = 'accepted' THEN modules.id END) as accepted_modules"
        ),
        db.raw(
          "COUNT(DISTINCT CASE WHEN modules.status = '运营中' THEN modules.id END) as operating_modules"
        )
      )
      .leftJoin('modules', 'hospitals.id', 'modules.hospital_id')
      .groupBy('hospitals.id', 'hospitals.name', 'hospitals.region', 'hospitals.health_level')
      .orderBy('hospitals.created_at', 'desc');

    return stats;
  }

  /**
   * 获取模块状态分布
   */
  async getModuleStatusDistribution(): Promise<
    Array<{
      status: string;
      count: number;
    }>
  > {
    const stats = await db('modules')
      .select('status')
      .count('* as count')
      .groupBy('status')
      .orderBy('count', 'desc');

    return stats.map((s: any) => ({
      status: s.status,
      count: Number(s.count),
    }));
  }

  /**
   * 获取健康度分布
   */
  async getHealthLevelDistribution(): Promise<
    Array<{
      health_level: string;
      count: number;
    }>
  > {
    const stats = await db('hospitals')
      .select('health_level')
      .count('* as count')
      .groupBy('health_level');

    return stats.map((s: any) => ({
      health_level: s.health_level,
      count: Number(s.count),
    }));
  }

  /**
   * 获取运营数据趋势
   */
  async getOperationalDataTrends(days: number = 30): Promise<
    Array<{
      date: string;
      total_usage: number;
      avg_usage: number;
      module_count: number;
    }>
  > {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const trends = await db('operational_data')
      .select(
        'date',
        db.raw('SUM(yesterday_usage + last_week_usage) as total_usage'),
        db.raw('AVG(yesterday_usage + last_week_usage) as avg_usage'),
        db.raw('COUNT(DISTINCT module_id) as module_count')
      )
      .where('date', '>=', startDate.toISOString().split('T')[0])
      .groupBy('date')
      .orderBy('date', 'asc');

    return trends;
  }

  /**
   * 获取模块趋势
   */
  async getModuleTrends(moduleName: string, days: number = 30): Promise<
    Array<{
      date: string;
      hospital_name: string;
      yesterday_usage: number;
      last_week_usage: number;
    }>
  > {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const trends = await db('operational_data')
      .select(
        'operational_data.date',
        'hospitals.name as hospital_name',
        'operational_data.yesterday_usage',
        'operational_data.last_week_usage'
      )
      .join('modules', 'operational_data.module_id', 'modules.id')
      .join('hospitals', 'operational_data.hospital_id', 'hospitals.id')
      .where('modules.name', moduleName)
      .where('operational_data.date', '>=', startDate.toISOString().split('T')[0])
      .orderBy('operational_data.date', 'asc');

    return trends;
  }

  /**
   * 获取缺陷统计
   */
  async getBugStats(): Promise<{
    total: number;
    by_status: Array<{ status: string; count: number }>;
    by_priority: Array<{ priority: string; count: number }>;
    by_hospital: Array<{ hospital_name: string; count: number }>;
  }> {
    const total = await db('bugs').count('* as count').first();

    const by_status = await db('bugs')
      .select('status')
      .count('* as count')
      .groupBy('status');

    const by_priority = await db('bugs')
      .select('priority')
      .count('* as count')
      .groupBy('priority');

    const by_hospital = await db('bugs')
      .select('hospitals.name as hospital_name')
      .count('bugs.id as count')
      .join('hospitals', 'bugs.hospital_id', 'hospitals.id')
      .groupBy('hospitals.name')
      .orderBy('count', 'desc')
      .limit(10);

    return {
      total: Number(total?.count) || 0,
      by_status: by_status.map((s: any) => ({
        status: s.status,
        count: Number(s.count),
      })),
      by_priority: by_priority.map((p: any) => ({
        priority: p.priority,
        count: Number(p.count),
      })),
      by_hospital: by_hospital.map((h: any) => ({
        hospital_name: h.hospital_name,
        count: Number(h.count),
      })),
    };
  }

  /**
   * 获取时间统计汇总
   */
  async getTimeStatisticsSummary(year: number): Promise<{
    total_hours: number;
    avg_weekly_hours: number;
    weeks_count: number;
    by_hospital: Array<{ hospital_name: string; total_hours: number }>;
  }> {
    const stats = await db('time_statistics')
      .where('year', year)
      .select(
        db.raw('SUM(time_spent_hours) as total_hours'),
        db.raw('COUNT(DISTINCT week_number) as weeks_count')
      )
      .first();

    const by_hospital = await db('time_statistics')
      .select('hospitals.name as hospital_name')
      .sum('time_spent_hours as total_hours')
      .join('hospitals', 'time_statistics.hospital_id', 'hospitals.id')
      .where('time_statistics.year', year)
      .groupBy('hospitals.name')
      .orderBy('total_hours', 'desc');

    const total_hours = parseFloat(stats?.total_hours || 0);
    const weeks_count = stats?.weeks_count || 0;
    const avg_weekly_hours = weeks_count > 0 ? total_hours / weeks_count : 0;

    return {
      total_hours,
      avg_weekly_hours,
      weeks_count: Number(weeks_count),
      by_hospital: by_hospital.map((h: any) => ({
        hospital_name: h.hospital_name,
        total_hours: Number(h.total_hours),
      })),
    };
  }

  /**
   * 获取最近的活动
   */
  async getRecentActivity(limit: number = 20): Promise<
    Array<{
      type: string;
      description: string;
      timestamp: Date;
      hospital_name?: string;
    }>
  > {
    // 获取最近的运营日志
    const logs = await db('operation_logs')
      .select(
        db.raw("'log' as type"),
        'operation_logs.content as description',
        'operation_logs.created_at as timestamp',
        'hospitals.name as hospital_name'
      )
      .join('hospitals', 'operation_logs.hospital_id', 'hospitals.id')
      .orderBy('operation_logs.created_at', 'desc')
      .limit(limit);

    // 获取最近的缺陷更新
    const bugs = await db('bugs')
      .select(
        db.raw("'bug' as type"),
        db.raw("CONCAT('Bug: ', title) as description"),
        'bugs.updated_at as timestamp',
        'hospitals.name as hospital_name'
      )
      .join('hospitals', 'bugs.hospital_id', 'hospitals.id')
      .orderBy('bugs.updated_at', 'desc')
      .limit(limit);

    // 合并并排序
    const activity = [...logs, ...bugs]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);

    return activity;
  }
}

export const dashboardService = new DashboardService();
