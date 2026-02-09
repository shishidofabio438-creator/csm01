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
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  reviewer_id?: string;
  reviewed_at?: Date;
  review_comment?: string;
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
      .leftJoin('users as reviewer', 'weekly_reports.reviewer_id', 'reviewer.id')
      .where('weekly_reports.hospital_id', hospitalId)
      .select(
        'weekly_reports.*',
        'author.name as author_name',
        'reviewer.name as reviewer_name'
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
      .leftJoin('users as reviewer', 'weekly_reports.reviewer_id', 'reviewer.id')
      .where('weekly_reports.id', id)
      .select(
        'weekly_reports.*',
        'author.name as author_name',
        'reviewer.name as reviewer_name'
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
   */
  async updateWeeklyReport(id: string, data: {
    content?: string;
    status?: 'draft' | 'submitted';
  }): Promise<any> {
    const updated = await db('weekly_reports')
      .where('id', id)
      .update({
        ...data,
        updated_at: new Date(),
      });

    if (!updated) {
      throw new Error('Weekly report not found');
    }

    logger.info(`Weekly report ${id} updated`);
    return this.getWeeklyReportById(id);
  }

  /**
   * 审核周报
   */
  async reviewWeeklyReport(id: string, data: {
    reviewer_id: string;
    status: 'approved' | 'rejected';
    review_comment?: string;
  }): Promise<any> {
    const updated = await db('weekly_reports')
      .where('id', id)
      .update({
        reviewer_id: data.reviewer_id,
        status: data.status,
        review_comment: data.review_comment || null,
        reviewed_at: new Date(),
        updated_at: new Date(),
      });

    if (!updated) {
      throw new Error('Weekly report not found');
    }

    logger.info(`Weekly report ${id} ${data.status} by reviewer ${data.reviewer_id}`);
    return this.getWeeklyReportById(id);
  }

  /**
   * 删除周报
   */
  async deleteWeeklyReport(id: string): Promise<void> {
    const result = await db('weekly_reports').where('id', id).delete();
    if (result === 0) {
      throw new Error('Weekly report not found');
    }
    logger.info(`Weekly report ${id} deleted`);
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
    return {
      id: r.id,
      hospitalId: r.hospital_id,
      authorId: r.author_id,
      authorName: r.author_name,
      year: r.year,
      weekNumber: r.week_number,
      content: r.content,
      status: r.status,
      reviewerId: r.reviewer_id,
      reviewerName: r.reviewer_name,
      reviewedAt: r.reviewed_at,
      reviewComment: r.review_comment,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }
}

export const weeklyReportService = new WeeklyReportService();
