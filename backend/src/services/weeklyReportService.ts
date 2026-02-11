import db from '../database/connection';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../app';

export interface WeeklyReport {
  id: string;
  hospital_id: string;
  author_id: string;
  year: number;
  week_number: number;
  content: string;
  status: 'draft' | 'submitted';
  created_at: Date;
  updated_at: Date;
}

export class WeeklyReportService {
  /**
   * 获取医院的周报列表
   */
  async getWeeklyReports(hospitalId: string, params?: {
    year?: number;
    status?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ reports: any[]; total: number }> {
    let query = db('weekly_reports')
      .leftJoin('users as author', 'weekly_reports.author_id', 'author.id')
      .where('weekly_reports.hospital_id', hospitalId)
      .select(
        'weekly_reports.*',
        'author.name as author_name'
      );

    if (params?.year) {
      query = query.where('weekly_reports.year', params.year);
    }
    if (params?.status) {
      query = query.where('weekly_reports.status', params.status);
    }

    const countQuery = db('weekly_reports').where('hospital_id', hospitalId);
    if (params?.year) countQuery.where('year', params.year);
    if (params?.status) countQuery.where('status', params.status);

    const total = await countQuery.count('* as count').first();
    const reports = await query
      .orderBy('weekly_reports.year', 'desc')
      .orderBy('weekly_reports.week_number', 'desc')
      .limit(params?.limit || 50)
      .offset(params?.offset || 0);

    return {
      reports: reports.map(r => this.transformReport(r)),
      total: Number(total?.count) || 0,
    };
  }

  /**
   * 获取单个周报
   */
  async getWeeklyReportById(id: string): Promise<any | null> {
    const report = await db('weekly_reports')
      .leftJoin('users as author', 'weekly_reports.author_id', 'author.id')
      .where('weekly_reports.id', id)
      .select(
        'weekly_reports.*',
        'author.name as author_name'
      )
      .first();

    return report ? this.transformReport(report) : null;
  }

  /**
   * 创建周报
   */
  async createWeeklyReport(data: {
    hospital_id: string;
    author_id: string;
    year: number;
    week_number: number;
    content: string;
    status?: 'draft' | 'submitted';
  }): Promise<any> {
    const id = uuidv4();

    await db('weekly_reports').insert({
      id,
      hospital_id: data.hospital_id,
      author_id: data.author_id,
      year: data.year,
      week_number: data.week_number,
      content: data.content,
      status: data.status || 'draft',
      created_at: new Date(),
      updated_at: new Date(),
    });

    logger.info(`Weekly report created for hospital ${data.hospital_id}, week ${data.week_number}/${data.year}`);
    return this.getWeeklyReportById(id);
  }

  /**
   * 更新周报
   * 检查是否在7天编辑期内
   */
  async updateWeeklyReport(id: string, data: {
    content?: string;
    status?: 'draft' | 'submitted';
  }, userId: string): Promise<any> {
    // 获取周报信息
    const report = await db('weekly_reports').where('id', id).first();

    if (!report) {
      throw new Error('Weekly report not found');
    }

    // 检查是否是作者本人
    if (report.author_id !== userId) {
      throw new Error('只能编辑自己创建的周报');
    }

    // 检查是否在7天编辑期内
    const createdAt = new Date(report.created_at);
    const now = new Date();
    const daysDiff = Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));

    if (daysDiff > 7) {
      throw new Error('周报创建超过7天，不允许修改');
    }

    const updated = await db('weekly_reports')
      .where('id', id)
      .update({
        ...data,
        updated_at: new Date(),
      });

    if (!updated) {
      throw new Error('Weekly report not found');
    }

    logger.info(`Weekly report ${id} updated by user ${userId}`);
    return this.getWeeklyReportById(id);
  }

  /**
   * 删除周报
   * 检查是否在7天编辑期内
   */
  async deleteWeeklyReport(id: string, userId: string): Promise<void> {
    // 获取周报信息
    const report = await db('weekly_reports').where('id', id).first();

    if (!report) {
      throw new Error('Weekly report not found');
    }

    // 检查是否是作者本人
    if (report.author_id !== userId) {
      throw new Error('只能删除自己创建的周报');
    }

    // 检查是否在7天编辑期内
    const createdAt = new Date(report.created_at);
    const now = new Date();
    const daysDiff = Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));

    if (daysDiff > 7) {
      throw new Error('周报创建超过7天，不允许删除');
    }

    const result = await db('weekly_reports').where('id', id).delete();
    if (result === 0) {
      throw new Error('Weekly report not found');
    }
    logger.info(`Weekly report ${id} deleted by user ${userId}`);
  }

  /**
   * 检查某周是否已有周报
   */
  async checkWeeklyReportExists(hospitalId: string, year: number, weekNumber: number): Promise<boolean> {
    const existing = await db('weekly_reports')
      .where({
        hospital_id: hospitalId,
        year,
        week_number: weekNumber,
      })
      .first();
    return !!existing;
  }

  private transformReport(r: any): any {
    // 计算是否可编辑（7天内）
    const createdAt = new Date(r.created_at);
    const now = new Date();
    const daysDiff = Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
    const canEdit = daysDiff <= 7;

    return {
      id: r.id,
      hospitalId: r.hospital_id,
      authorId: r.author_id,
      authorName: r.author_name,
      year: r.year,
      weekNumber: r.week_number,
      content: r.content,
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      canEdit, // 添加可编辑标志
      daysOld: daysDiff, // 添加天数信息
    };
  }
}

export const weeklyReportService = new WeeklyReportService();
