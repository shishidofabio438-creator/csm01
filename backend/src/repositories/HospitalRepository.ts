// 医院数据访问层
import { BaseRepository, QueryFilters, PaginatedResult } from './BaseRepository';
import { Hospital, HealthLevel } from '../types';

export interface HospitalFilters extends QueryFilters {
  region?: string;
  province?: string;
  health_level?: HealthLevel;
  search?: string;
}

export class HospitalRepository extends BaseRepository<Hospital> {
  constructor() {
    super('hospitals');
  }

  /**
   * 获取医院列表（带过滤）
   */
  async findWithFilters(filters?: HospitalFilters): Promise<PaginatedResult<Hospital>> {
    let query = this.query();

    if (filters?.region) {
      query = query.where('region', filters.region);
    }
    if (filters?.province) {
      query = query.where('province', filters.province);
    }
    if (filters?.health_level) {
      query = query.where('health_level', filters.health_level);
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
   * 根据名称查找医院
   */
  async findByName(name: string): Promise<Hospital | null> {
    return this.findOneBy({ name } as Partial<Hospital>);
  }

  /**
   * 根据区域获取医院
   */
  async findByRegion(region: string): Promise<Hospital[]> {
    return this.findBy({ region } as Partial<Hospital>);
  }

  /**
   * 获取医院统计
   */
  async getStats(): Promise<{
    total: number;
    byRegion: Record<string, number>;
    byHealthLevel: Record<string, number>;
  }> {
    const total = await this.count();

    const byRegionResult = await this.db('hospitals')
      .select('region')
      .count('* as count')
      .groupBy('region');

    const byHealthLevelResult = await this.db('hospitals')
      .select('health_level')
      .count('* as count')
      .groupBy('health_level');

    const byRegion: Record<string, number> = {};
    byRegionResult.forEach((r: any) => {
      byRegion[r.region] = Number(r.count);
    });

    const byHealthLevel: Record<string, number> = {};
    byHealthLevelResult.forEach((r: any) => {
      byHealthLevel[r.health_level || 'unknown'] = Number(r.count);
    });

    return { total, byRegion, byHealthLevel };
  }
}

export const hospitalRepository = new HospitalRepository();
