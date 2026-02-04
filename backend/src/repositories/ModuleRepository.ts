// 模块数据访问层
import { BaseRepository, QueryFilters, PaginatedResult } from './BaseRepository';
import { Module } from '../types';

export interface ModuleFilters extends QueryFilters {
  hospital_id?: string;
  status?: string;
  acceptance_status?: string;
  search?: string;
}

export class ModuleRepository extends BaseRepository<Module> {
  constructor() {
    super('modules');
  }

  /**
   * 获取模块列表（带过滤）
   */
  async findWithFilters(filters?: ModuleFilters): Promise<PaginatedResult<Module>> {
    let query = this.query();

    if (filters?.hospital_id) {
      query = query.where('hospital_id', filters.hospital_id);
    }
    if (filters?.status) {
      query = query.where('status', filters.status);
    }
    if (filters?.acceptance_status) {
      query = query.where('acceptance_status', filters.acceptance_status);
    }
    if (filters?.search) {
      query = query.where('name', 'like', `%${filters.search}%`);
    }

    const countResult = await query.clone().count('* as count').first();
    const total = Number(countResult?.count) || 0;

    const limit = filters?.limit || 50;
    const offset = filters?.offset || 0;

    const data = await query
      .orderBy(filters?.orderBy || 'created_at', filters?.orderDir || 'desc')
      .limit(limit)
      .offset(offset);

    return { data, total, limit, offset };
  }

  /**
   * 根据医院ID获取模块
   */
  async findByHospitalId(hospitalId: string): Promise<Module[]> {
    return this.query()
      .where('hospital_id', hospitalId)
      .orderBy('created_at', 'desc');
  }

  /**
   * 获取模块统计
   */
  async getStats(): Promise<{
    total: number;
    byStatus: Record<string, number>;
    byAcceptanceStatus: Record<string, number>;
  }> {
    const total = await this.count();

    const byStatusResult = await this.db('modules')
      .select('status')
      .count('* as count')
      .groupBy('status');

    const byAcceptanceStatusResult = await this.db('modules')
      .select('acceptance_status')
      .count('* as count')
      .groupBy('acceptance_status');

    const byStatus: Record<string, number> = {};
    byStatusResult.forEach((r: any) => {
      byStatus[r.status || 'unknown'] = Number(r.count);
    });

    const byAcceptanceStatus: Record<string, number> = {};
    byAcceptanceStatusResult.forEach((r: any) => {
      byAcceptanceStatus[r.acceptance_status || 'unknown'] = Number(r.count);
    });

    return { total, byStatus, byAcceptanceStatus };
  }

  /**
   * 更新模块状态
   */
  async updateStatus(id: string, status: string): Promise<Module> {
    return this.update(id, { status } as Partial<Module>);
  }

  /**
   * 更新验收状态
   */
  async updateAcceptanceStatus(id: string, acceptanceStatus: string): Promise<Module> {
    return this.update(id, { acceptance_status: acceptanceStatus } as Partial<Module>);
  }
}

export const moduleRepository = new ModuleRepository();
