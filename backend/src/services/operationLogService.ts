import db from '../database/connection';
import { OperationLog } from '../types';
import { logger } from '../app';
import { v4 as uuidv4 } from 'uuid';

export class OperationLogService {
  /**
   * 获取医院的运营日志
   */
  async getOperationLogs(hospitalId: string, filters?: {
    start_date?: string;
    end_date?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ logs: OperationLog[]; total: number }> {
    let query = db('operation_logs').where('hospital_id', hospitalId);

    if (filters?.start_date) {
      query = query.where('date', '>=', filters.start_date);
    }
    if (filters?.end_date) {
      query = query.where('date', '<=', filters.end_date);
    }

    const total = await query.clone().count('* as count').first();
    const logs = await query
      .orderBy('date', 'desc')
      .limit(filters?.limit || 50)
      .offset(filters?.offset || 0);

    return {
      logs,
      total: Number(total?.count) || 0,
    };
  }

  /**
   * 获取运营日志详情
   */
  async getOperationLogById(id: string): Promise<OperationLog | null> {
    const log = await db('operation_logs').where('id', id).first();
    return log || null;
  }

  /**
   * 创建运营日志
   */
  async createOperationLog(data: Omit<OperationLog, 'id' | 'created_at'>): Promise<OperationLog> {
    const [log] = await db('operation_logs')
      .insert({
        id: uuidv4(),
        ...data,
        created_at: new Date(),
      })
      .returning('*');

    logger.info(`Operation log created for hospital ${data.hospital_id}`);
    return log;
  }

  /**
   * 删除运营日志
   */
  async deleteOperationLog(id: string): Promise<void> {
    const result = await db('operation_logs').where('id', id).delete();
    if (result === 0) {
      throw new Error('Operation log not found');
    }
    logger.info(`Operation log deleted: ${id}`);
  }

  /**
   * 获取医院的最近日志
   */
  async getRecentLogs(hospitalId: string, days: number = 7): Promise<OperationLog[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const logs = await db('operation_logs')
      .where('hospital_id', hospitalId)
      .where('date', '>=', startDate.toISOString().split('T')[0])
      .orderBy('date', 'desc')
      .limit(50);

    return logs;
  }
}

export const operationLogService = new OperationLogService();
