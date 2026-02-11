import { v4 as uuidv4 } from 'uuid';
import db from '../database/connection';
import { HospitalBaseline, ModuleWeeklyData } from '../types';
import { logger } from '../app';

export class ModuleOperationalService {
  // ==================== 基线数据 ====================

  /**
   * 获取医院模块的基线数据
   */
  async getBaseline(hospitalId: string, moduleName: string): Promise<HospitalBaseline | null> {
    try {
      const baseline = await db('hospital_baselines')
        .where({ hospital_id: hospitalId, module_name: moduleName })
        .first();
      return baseline || null;
    } catch (error) {
      logger.error('Get baseline error:', error);
      throw error;
    }
  }

  /**
   * 获取医院所有模块的基线数据
   */
  async getAllBaselines(hospitalId: string): Promise<HospitalBaseline[]> {
    try {
      return await db('hospital_baselines')
        .where({ hospital_id: hospitalId })
        .orderBy('module_name');
    } catch (error) {
      logger.error('Get all baselines error:', error);
      throw error;
    }
  }

  /**
   * 创建或更新基线数据
   */
  async upsertBaseline(data: {
    hospital_id: string;
    module_name: string;
    daily_registration: number;
    weekly_registration?: number;
    monthly_registration?: number;
  }): Promise<HospitalBaseline> {
    try {
      const now = new Date();
      const weeklyReg = data.weekly_registration ?? data.daily_registration * 7;
      const monthlyReg = data.monthly_registration ?? data.daily_registration * 30;

      const existing = await this.getBaseline(data.hospital_id, data.module_name);

      if (existing) {
        await db('hospital_baselines')
          .where({ id: existing.id })
          .update({
            daily_registration: data.daily_registration,
            weekly_registration: weeklyReg,
            monthly_registration: monthlyReg,
            updated_at: now,
          });
        return { ...existing, ...data, weekly_registration: weeklyReg, monthly_registration: monthlyReg, updated_at: now };
      } else {
        const newBaseline: HospitalBaseline = {
          id: uuidv4(),
          hospital_id: data.hospital_id,
          module_name: data.module_name,
          daily_registration: data.daily_registration,
          weekly_registration: weeklyReg,
          monthly_registration: monthlyReg,
          created_at: now,
          updated_at: now,
        };
        await db('hospital_baselines').insert(newBaseline);
        return newBaseline;
      }
    } catch (error) {
      logger.error('Upsert baseline error:', error);
      throw error;
    }
  }

  // ==================== 周运营数据 ====================

  /**
   * 获取周运营数据列表
   */
  async getWeeklyData(
    hospitalId: string,
    moduleName: string,
    filters?: {
      year?: number;
      week_number?: number;
      limit?: number;
      offset?: number;
    }
  ): Promise<{ data: ModuleWeeklyData[]; total: number }> {
    try {
      let query = db('module_weekly_data')
        .where({ hospital_id: hospitalId, module_name: moduleName });

      if (filters?.year) {
        query = query.where('year', filters.year);
      }
      if (filters?.week_number) {
        query = query.where('week_number', filters.week_number);
      }

      const countResult = await query.clone().count('* as count').first();
      const total = Number(countResult?.count) || 0;

      const limit = filters?.limit || 50;
      const offset = filters?.offset || 0;

      const data = await query
        .orderBy([
          { column: 'year', order: 'desc' },
          { column: 'week_number', order: 'desc' },
        ])
        .limit(limit)
        .offset(offset);

      return { data, total };
    } catch (error) {
      logger.error('Get weekly data error:', error);
      throw error;
    }
  }

  /**
   * 获取单条周数据
   */
  async getWeeklyDataByWeek(
    hospitalId: string,
    moduleName: string,
    year: number,
    weekNumber: number
  ): Promise<ModuleWeeklyData | null> {
    try {
      const data = await db('module_weekly_data')
        .where({
          hospital_id: hospitalId,
          module_name: moduleName,
          year,
          week_number: weekNumber,
        })
        .first();
      return data || null;
    } catch (error) {
      logger.error('Get weekly data by week error:', error);
      throw error;
    }
  }

  /**
   * 创建或更新周运营数据
   */
  async upsertWeeklyData(data: {
    hospital_id: string;
    module_name: string;
    year: number;
    week_number: number;
    department_clicks?: number;
    usage_rate?: number;
    inquiry_count?: number;
    fill_rate?: number;
    completed_count?: number;
    completion_rate?: number;
    created_by?: string;
  }): Promise<ModuleWeeklyData> {
    try {
      const now = new Date();
      const existing = await this.getWeeklyDataByWeek(
        data.hospital_id,
        data.module_name,
        data.year,
        data.week_number
      );

      if (existing) {
        const updateData = {
          department_clicks: data.department_clicks ?? existing.department_clicks,
          usage_rate: data.usage_rate ?? existing.usage_rate,
          inquiry_count: data.inquiry_count ?? existing.inquiry_count,
          fill_rate: data.fill_rate ?? existing.fill_rate,
          completed_count: data.completed_count ?? existing.completed_count,
          completion_rate: data.completion_rate ?? existing.completion_rate,
          updated_at: now,
        };
        await db('module_weekly_data')
          .where({ id: existing.id })
          .update(updateData);
        return { ...existing, ...updateData };
      } else {
        const newData: ModuleWeeklyData = {
          id: uuidv4(),
          hospital_id: data.hospital_id,
          module_name: data.module_name,
          year: data.year,
          week_number: data.week_number,
          department_clicks: data.department_clicks || 0,
          usage_rate: data.usage_rate || 0,
          inquiry_count: data.inquiry_count || 0,
          fill_rate: data.fill_rate || 0,
          completed_count: data.completed_count || 0,
          completion_rate: data.completion_rate || 0,
          created_by: data.created_by,
          created_at: now,
          updated_at: now,
        };
        await db('module_weekly_data').insert(newData);
        return newData;
      }
    } catch (error) {
      logger.error('Upsert weekly data error:', error);
      throw error;
    }
  }

  /**
   * 删除周运营数据
   */
  async deleteWeeklyData(id: string): Promise<void> {
    try {
      const deleted = await db('module_weekly_data').where({ id }).delete();
      if (!deleted) {
        throw new Error('Weekly data not found');
      }
    } catch (error) {
      logger.error('Delete weekly data error:', error);
      throw error;
    }
  }

  /**
   * 删除指定周的数据
   */
  async deleteWeeklyDataByWeek(
    hospitalId: string,
    moduleName: string,
    year: number,
    weekNumber: number
  ): Promise<void> {
    try {
      await db('module_weekly_data')
        .where({
          hospital_id: hospitalId,
          module_name: moduleName,
          year,
          week_number: weekNumber,
        })
        .delete();
    } catch (error) {
      logger.error('Delete weekly data by week error:', error);
      throw error;
    }
  }

  // ==================== 统计数据 ====================

  /**
   * 获取模块统计数据
   */
  async getModuleStats(hospitalId: string, moduleName: string): Promise<{
    baseline: HospitalBaseline | null;
    totalWeeks: number;
    avgDepartmentClicks: number;
    avgUsageRate: number;
    avgCompletionRate: number;
    latestWeekData: ModuleWeeklyData | null;
  }> {
    try {
      const baseline = await this.getBaseline(hospitalId, moduleName);

      const statsResult = await db('module_weekly_data')
        .where({ hospital_id: hospitalId, module_name: moduleName })
        .select(
          db.raw('COUNT(*) as total_weeks'),
          db.raw('AVG(department_clicks) as avg_department_clicks'),
          db.raw('AVG(usage_rate) as avg_usage_rate'),
          db.raw('AVG(completion_rate) as avg_completion_rate')
        )
        .first();

      const latestWeekData = await db('module_weekly_data')
        .where({ hospital_id: hospitalId, module_name: moduleName })
        .orderBy([
          { column: 'year', order: 'desc' },
          { column: 'week_number', order: 'desc' },
        ])
        .first();

      return {
        baseline,
        totalWeeks: Number(statsResult?.total_weeks) || 0,
        avgDepartmentClicks: Math.round(Number(statsResult?.avg_department_clicks) || 0),
        avgUsageRate: Math.round((Number(statsResult?.avg_usage_rate) || 0) * 100) / 100,
        avgCompletionRate: Math.round((Number(statsResult?.avg_completion_rate) || 0) * 100) / 100,
        latestWeekData: latestWeekData || null,
      };
    } catch (error) {
      logger.error('Get module stats error:', error);
      throw error;
    }
  }

  /**
   * 获取所有周运营数据（用于运营数据看板）
   */
  async getAllWeeklyData(filters?: {
    hospital_id?: string;
    module_name?: string;
    year?: number;
    week_number?: number;
    limit?: number;
    offset?: number;
  }): Promise<{ data: any[]; total: number }> {
    try {
      // Base query for count (without JOIN to avoid GROUP BY issues)
      let countQuery = db('module_weekly_data');

      if (filters?.hospital_id) {
        countQuery = countQuery.where('hospital_id', filters.hospital_id);
      }
      if (filters?.module_name) {
        countQuery = countQuery.where('module_name', filters.module_name);
      }
      if (filters?.year) {
        countQuery = countQuery.where('year', filters.year);
      }
      if (filters?.week_number) {
        countQuery = countQuery.where('week_number', filters.week_number);
      }

      const countResult = await countQuery.count('* as count').first();
      const total = Number(countResult?.count) || 0;

      // Data query with JOIN
      let dataQuery = db('module_weekly_data')
        .leftJoin('hospitals', 'module_weekly_data.hospital_id', 'hospitals.id')
        .select(
          'module_weekly_data.*',
          'hospitals.name as hospital_name'
        );

      if (filters?.hospital_id) {
        dataQuery = dataQuery.where('module_weekly_data.hospital_id', filters.hospital_id);
      }
      if (filters?.module_name) {
        dataQuery = dataQuery.where('module_weekly_data.module_name', filters.module_name);
      }
      if (filters?.year) {
        dataQuery = dataQuery.where('module_weekly_data.year', filters.year);
      }
      if (filters?.week_number) {
        dataQuery = dataQuery.where('module_weekly_data.week_number', filters.week_number);
      }

      const limit = filters?.limit || 100;
      const offset = filters?.offset || 0;

      const data = await dataQuery
        .orderBy([
          { column: 'module_weekly_data.year', order: 'desc' },
          { column: 'module_weekly_data.week_number', order: 'desc' },
        ])
        .limit(limit)
        .offset(offset);

      return { data, total };
    } catch (error) {
      logger.error('Get all weekly data error:', error);
      throw error;
    }
  }
}

export const moduleOperationalService = new ModuleOperationalService();
