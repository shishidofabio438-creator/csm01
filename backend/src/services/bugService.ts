import db from '../database/connection';
import { Bug } from '../types';
import { logger } from '../app';
import { v4 as uuidv4 } from 'uuid';

export class BugService {
  /**
   * 获取缺陷列表
   */
  async getBugs(filters?: {
    hospital_id?: string;
    module_id?: string;
    status?: 'open' | 'in_progress' | 'resolved' | 'closed';
    priority?: 'high' | 'medium' | 'low';
    assigned_to?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ bugs: Bug[]; total: number }> {
    let query = db('bugs');

    if (filters?.hospital_id) {
      query = query.where('hospital_id', filters.hospital_id);
    }
    if (filters?.module_id) {
      query = query.where('module_id', filters.module_id);
    }
    if (filters?.status) {
      query = query.where('status', filters.status);
    }
    if (filters?.priority) {
      query = query.where('priority', filters.priority);
    }
    if (filters?.assigned_to) {
      query = query.where('assigned_to', filters.assigned_to);
    }

    const total = await query.clone().count('* as count').first();
    const bugs = await query
      .orderBy('created_at', 'desc')
      .limit(filters?.limit || 50)
      .offset(filters?.offset || 0);

    return {
      bugs,
      total: Number(total?.count) || 0,
    };
  }

  /**
   * 获取缺陷详情
   */
  async getBugById(id: string): Promise<Bug | null> {
    const bug = await db('bugs').where('id', id).first();
    return bug || null;
  }

  /**
   * 创建缺陷
   */
  async createBug(data: Omit<Bug, 'id' | 'created_at' | 'updated_at'>): Promise<Bug> {
    const bugId = uuidv4();
    await db('bugs').insert({
      id: bugId,
      ...data,
      status: data.status || 'open',
    });

    // MySQL doesn't support RETURNING, so we need to fetch the created bug
    const bug = await db('bugs').where('id', bugId).first();

    logger.info(`Bug created: ${bug.title}`);
    return bug;
  }

  /**
   * 更新缺陷
   */
  async updateBug(id: string, data: Partial<Bug>): Promise<Bug> {
    const [bug] = await db('bugs')
      .where('id', id)
      .update(data)
      .returning('*');

    if (!bug) {
      throw new Error('Bug not found');
    }

    logger.info(`Bug updated: ${bug.title}`);
    return bug;
  }

  /**
   * 删除缺陷
   */
  async deleteBug(id: string): Promise<void> {
    const result = await db('bugs').where('id', id).delete();
    if (result === 0) {
      throw new Error('Bug not found');
    }
    logger.info(`Bug deleted: ${id}`);
  }

  /**
   * 获取医院的缺陷统计
   */
  async getHospitalBugStats(hospitalId: string): Promise<{
    total: number;
    open: number;
    in_progress: number;
    resolved: number;
    closed: number;
    high_priority: number;
  }> {
    // 使用数据库级别的聚合查询，而不是在内存中过滤
    const baseQuery = db('bugs').where('hospital_id', hospitalId);

    const [stats] = await db('bugs')
      .where('hospital_id', hospitalId)
      .select(
        db.raw('COUNT(*) as total'),
        db.raw("SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) as open"),
        db.raw("SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress"),
        db.raw("SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) as resolved"),
        db.raw("SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) as closed"),
        db.raw("SUM(CASE WHEN priority = 'high' THEN 1 ELSE 0 END) as high_priority")
      );

    return {
      total: Number(stats?.total) || 0,
      open: Number(stats?.open) || 0,
      in_progress: Number(stats?.in_progress) || 0,
      resolved: Number(stats?.resolved) || 0,
      closed: Number(stats?.closed) || 0,
      high_priority: Number(stats?.high_priority) || 0,
    };
  }

  /**
   * 分配缺陷
   */
  async assignBug(id: string, assignedTo: string): Promise<Bug> {
    const [bug] = await db('bugs')
      .where('id', id)
      .update({ assigned_to: assignedTo })
      .returning('*');

    if (!bug) {
      throw new Error('Bug not found');
    }

    logger.info(`Bug assigned: ${bug.title} to ${assignedTo}`);
    return bug;
  }

  /**
   * 更新缺陷状态
   */
  async updateBugStatus(id: string, status: 'open' | 'in_progress' | 'resolved' | 'closed'): Promise<Bug> {
    const [bug] = await db('bugs')
      .where('id', id)
      .update({ status })
      .returning('*');

    if (!bug) {
      throw new Error('Bug not found');
    }

    logger.info(`Bug status updated: ${bug.title} to ${status}`);
    return bug;
  }
}

export const bugService = new BugService();
