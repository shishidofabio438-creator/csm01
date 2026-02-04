import db from '../database/connection';
import { OperationalData } from '../types';
import { logger } from '../app';

export class OperationalDataService {
  /**
   * 获取运营数据
   */
  async getOperationalData(filters?: {
    module_id?: string;
    hospital_id?: string;
    start_date?: string;
    end_date?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ data: OperationalData[]; total: number }> {
    let query = db('operational_data');

    if (filters?.module_id) {
      query = query.where('module_id', filters.module_id);
    }
    if (filters?.hospital_id) {
      query = query.where('hospital_id', filters.hospital_id);
    }
    if (filters?.start_date) {
      query = query.where('date', '>=', filters.start_date);
    }
    if (filters?.end_date) {
      query = query.where('date', '<=', filters.end_date);
    }

    const total = await query.clone().count('* as count').first();
    const data = await query
      .orderBy('date', 'desc')
      .limit(filters?.limit || 100)
      .offset(filters?.offset || 0);

    return {
      data,
      total: Number(total?.count) || 0,
    };
  }

  /**
   * 获取模块的运营数据
   */
  async getModuleOperationalData(moduleId: string, filters?: {
    start_date?: string;
    end_date?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ data: OperationalData[]; total: number }> {
    return this.getOperationalData({
      module_id: moduleId,
      ...filters,
    });
  }

  /**
   * 创建或更新运营数据
   * 使用数据库级别的 upsert 操作，避免竞态条件
   */
  async upsertOperationalData(data: Omit<OperationalData, 'id' | 'created_at' | 'updated_at'>): Promise<OperationalData> {
    // 使用数据库级别的 upsert，避免竞态条件
    // 对于 MySQL，使用 INSERT ... ON DUPLICATE KEY UPDATE
    const result = await db('operational_data')
      .insert(data)
      .onConflict(['module_id', 'date'])
      .merge();

    // 获取插入或更新后的记录
    const upsertedRecord = await db('operational_data')
      .where('module_id', data.module_id)
      .where('date', data.date)
      .first();

    if (result.length > 0) {
      logger.info(`Operational data created: ${data.module_id} on ${data.date}`);
    } else {
      logger.info(`Operational data updated: ${data.module_id} on ${data.date}`);
    }

    return upsertedRecord;
  }

  /**
   * 批量导入运营数据
   */
  async batchImportOperationalData(dataList: Omit<OperationalData, 'id' | 'created_at' | 'updated_at'>[]): Promise<{
    imported: number;
    failed: number;
    errors: any[];
  }> {
    let imported = 0;
    let failed = 0;
    const errors: any[] = [];

    for (const data of dataList) {
      try {
        await this.upsertOperationalData(data);
        imported++;
      } catch (error: any) {
        failed++;
        errors.push({
          data,
          error: error.message,
        });
        logger.error(`Failed to import operational data: ${error.message}`);
      }
    }

    logger.info(`Batch import completed: ${imported} imported, ${failed} failed`);
    return { imported, failed, errors };
  }

  /**
   * 删除运营数据
   */
  async deleteOperationalData(id: string): Promise<void> {
    const result = await db('operational_data').where('id', id).delete();
    if (result === 0) {
      throw new Error('Operational data not found');
    }
    logger.info(`Operational data deleted: ${id}`);
  }

  /**
   * 获取模块的统计数据
   */
  async getModuleStats(moduleId: string): Promise<{
    total_records: number;
    avg_yesterday_usage: number;
    avg_last_week_usage: number;
    max_yesterday_usage: number;
    max_last_week_usage: number;
  }> {
    const stats = await db('operational_data')
      .where('module_id', moduleId)
      .select(
        db.raw('COUNT(*) as total_records'),
        db.raw('AVG(yesterday_usage) as avg_yesterday_usage'),
        db.raw('AVG(last_week_usage) as avg_last_week_usage'),
        db.raw('MAX(yesterday_usage) as max_yesterday_usage'),
        db.raw('MAX(last_week_usage) as max_last_week_usage')
      )
      .first();

    return {
      total_records: stats?.total_records || 0,
      avg_yesterday_usage: parseFloat(stats?.avg_yesterday_usage || 0),
      avg_last_week_usage: parseFloat(stats?.avg_last_week_usage || 0),
      max_yesterday_usage: stats?.max_yesterday_usage || 0,
      max_last_week_usage: stats?.max_last_week_usage || 0,
    };
  }
}

export const operationalDataService = new OperationalDataService();
