import db from '../database/connection';
import { TimeStatistics } from '../types';
import { logger } from '../app';

export class TimeStatisticsService {
  /**
   * 获取时间统计数据
   */
  async getTimeStatistics(filters?: {
    hospital_id?: string;
    module_id?: string;
    year?: number;
    week_number?: number;
    limit?: number;
    offset?: number;
  }): Promise<{ data: TimeStatistics[]; total: number }> {
    let query = db('time_statistics');

    if (filters?.hospital_id) {
      query = query.where('hospital_id', filters.hospital_id);
    }
    if (filters?.module_id) {
      query = query.where('module_id', filters.module_id);
    }
    if (filters?.year) {
      query = query.where('year', filters.year);
    }
    if (filters?.week_number) {
      query = query.where('week_number', filters.week_number);
    }

    const total = await query.clone().count('* as count').first();
    const data = await query
      .orderBy('year', 'desc')
      .orderBy('week_number', 'desc')
      .limit(filters?.limit || 100)
      .offset(filters?.offset || 0);

    return {
      data,
      total: Number(total?.count) || 0,
    };
  }

  /**
   * 获取医院的时间统计
   */
  async getHospitalTimeStatistics(hospitalId: string, filters?: {
    year?: number;
    week_number?: number;
    limit?: number;
    offset?: number;
  }): Promise<{ data: TimeStatistics[]; total: number }> {
    return this.getTimeStatistics({
      hospital_id: hospitalId,
      ...filters,
    });
  }

  /**
   * 创建或更新时间统计
   */
  async upsertTimeStatistics(data: Omit<TimeStatistics, 'id' | 'created_at' | 'updated_at'>): Promise<TimeStatistics> {
    // 检查是否已存在
    const existing = await db('time_statistics')
      .where('hospital_id', data.hospital_id)
      .where('module_id', data.module_id || null)
      .where('year', data.year)
      .where('week_number', data.week_number)
      .first();

    let result;
    if (existing) {
      [result] = await db('time_statistics')
        .where('id', existing.id)
        .update(data)
        .returning('*');
      logger.info(`Time statistics updated: ${data.hospital_id} week ${data.week_number}`);
    } else {
      [result] = await db('time_statistics')
        .insert(data)
        .returning('*');
      logger.info(`Time statistics created: ${data.hospital_id} week ${data.week_number}`);
    }

    return result;
  }

  /**
   * 批量导入时间统计
   */
  async batchImportTimeStatistics(dataList: Omit<TimeStatistics, 'id' | 'created_at' | 'updated_at'>[]): Promise<{
    imported: number;
    failed: number;
    errors: any[];
  }> {
    let imported = 0;
    let failed = 0;
    const errors: any[] = [];

    for (const data of dataList) {
      try {
        await this.upsertTimeStatistics(data);
        imported++;
      } catch (error: any) {
        failed++;
        errors.push({
          data,
          error: error.message,
        });
        logger.error(`Failed to import time statistics: ${error.message}`);
      }
    }

    logger.info(`Batch import completed: ${imported} imported, ${failed} failed`);
    return { imported, failed, errors };
  }

  /**
   * 删除时间统计
   */
  async deleteTimeStatistics(id: string): Promise<void> {
    const result = await db('time_statistics').where('id', id).delete();
    if (result === 0) {
      throw new Error('Time statistics not found');
    }
    logger.info(`Time statistics deleted: ${id}`);
  }

  /**
   * 获取医院的周统计汇总
   */
  async getWeeklySummary(hospitalId: string, year: number, week: number): Promise<{
    total_hours: number;
    modules_count: number;
    modules: TimeStatistics[];
  }> {
    const modules = await db('time_statistics')
      .where('hospital_id', hospitalId)
      .where('year', year)
      .where('week_number', week);

    const total_hours = modules.reduce((sum, m) => sum + parseFloat(m.time_spent_hours), 0);

    return {
      total_hours,
      modules_count: modules.length,
      modules,
    };
  }

  /**
   * 获取医院的年度统计
   */
  async getYearlySummary(hospitalId: string, year: number): Promise<{
    total_hours: number;
    weeks_count: number;
    avg_weekly_hours: number;
  }> {
    const stats = await db('time_statistics')
      .where('hospital_id', hospitalId)
      .where('year', year)
      .select(
        db.raw('SUM(time_spent_hours) as total_hours'),
        db.raw('COUNT(DISTINCT week_number) as weeks_count')
      )
      .first();

    const total_hours = parseFloat(stats?.total_hours || 0);
    const weeks_count = stats?.weeks_count || 0;
    const avg_weekly_hours = weeks_count > 0 ? total_hours / weeks_count : 0;

    return {
      total_hours,
      weeks_count,
      avg_weekly_hours,
    };
  }
}

export const timeStatisticsService = new TimeStatisticsService();
