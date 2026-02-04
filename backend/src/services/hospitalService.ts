import db from '../database/connection';
import { Hospital, HealthLevel, Module } from '../types';
import { logger } from '../app';
import { v4 as uuidv4 } from 'uuid';
import { transformHospitalForApi, transformHospitalWithModulesForApi, transformModuleForApi } from '../utils/transform';

export class HospitalService {
  /**
   * 获取医院列表
   */
  async getHospitals(filters?: {
    region?: string;
    province?: string;
    health_level?: HealthLevel;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ hospitals: Hospital[]; total: number }> {
    let query = db('hospitals')
      .leftJoin('users', 'hospitals.manager_id', 'users.id')
      .select(
        'hospitals.*',
        'users.name as manager_name'
      );

    if (filters?.region) {
      query = query.where('hospitals.region', filters.region);
    }
    if (filters?.province) {
      query = query.where('hospitals.province', filters.province);
    }
    if (filters?.health_level) {
      query = query.where('hospitals.health_level', filters.health_level);
    }
    if (filters?.search) {
      query = query.where('hospitals.name', 'like', `%${filters.search}%`);
    }

    const countQuery = db('hospitals');
    if (filters?.region) countQuery.where('region', filters.region);
    if (filters?.province) countQuery.where('province', filters.province);
    if (filters?.health_level) countQuery.where('health_level', filters.health_level);
    if (filters?.search) countQuery.where('name', 'like', `%${filters.search}%`);

    const total = await countQuery.count('* as count').first();
    const hospitals = await query
      .orderBy('hospitals.created_at', 'desc')
      .limit(filters?.limit || 50)
      .offset(filters?.offset || 0);

    return {
      hospitals: hospitals.map(h => transformHospitalForApi(h)),
      total: Number(total?.count) || 0,
    };
  }

  /**
   * 获取医院详情
   */
  async getHospitalById(id: string): Promise<any | null> {
    const hospital = await db('hospitals')
      .leftJoin('users', 'hospitals.manager_id', 'users.id')
      .where('hospitals.id', id)
      .select(
        'hospitals.*',
        'users.name as manager_name'
      )
      .first();
    return hospital ? transformHospitalForApi(hospital) : null;
  }

  /**
   * 创建医院
   */
  async createHospital(data: Omit<Hospital, 'id' | 'created_at' | 'updated_at'>): Promise<any> {
    const id = uuidv4();
    // 默认运营开始时间为系统录入时间
    const today = new Date().toISOString().split('T')[0];
    await db('hospitals')
      .insert({
        id,
        ...data,
        health_level: data.health_level || 'green',
        launch_date: (data as any).launch_date || today,
      });

    // MySQL 不支持 returning，需要单独查询
    const hospital = await db('hospitals')
      .leftJoin('users', 'hospitals.manager_id', 'users.id')
      .where('hospitals.id', id)
      .select(
        'hospitals.*',
        'users.name as manager_name'
      )
      .first();

    logger.info(`Hospital created: ${hospital.name}`);
    return transformHospitalForApi(hospital);
  }

  /**
   * 更新医院
   */
  async updateHospital(id: string, data: Partial<Hospital>): Promise<any> {
    const updated = await db('hospitals')
      .where('id', id)
      .update(data);

    if (!updated) {
      throw new Error('Hospital not found');
    }

    // MySQL 不支持 returning，需要单独查询
    const hospital = await db('hospitals')
      .leftJoin('users', 'hospitals.manager_id', 'users.id')
      .where('hospitals.id', id)
      .select(
        'hospitals.*',
        'users.name as manager_name'
      )
      .first();

    logger.info(`Hospital updated: ${hospital.name}`);
    return transformHospitalForApi(hospital);
  }

  /**
   * 删除医院
   */
  async deleteHospital(id: string): Promise<void> {
    const result = await db('hospitals').where('id', id).delete();
    if (result === 0) {
      throw new Error('Hospital not found');
    }
    logger.info(`Hospital deleted: ${id}`);
  }

  /**
   * 获取医院统计信息
   */
  async getHospitalStats(): Promise<{
    totalHospitals: number;
    totalModules: number;
    verifiedHospitals: number;
  }> {
    const totalHospitals = await db('hospitals').count('* as count').first();
    const totalModules = await db('modules').count('* as count').first();
    const verifiedHospitals = await db('hospitals')
      .join('modules', 'hospitals.id', 'modules.hospital_id')
      .where('modules.acceptance_status', 'accepted')
      .countDistinct('hospitals.id as count')
      .first();

    return {
      totalHospitals: Number(totalHospitals?.count) || 0,
      totalModules: Number(totalModules?.count) || 0,
      verifiedHospitals: Number(verifiedHospitals?.count) || 0,
    };
  }

  /**
   * 获取医院的模块
   */
  async getHospitalModules(hospitalId: string): Promise<Module[]> {
    const modules = await db('modules')
      .where('hospital_id', hospitalId)
      .orderBy('created_at', 'desc');
    return modules;
  }

  /**
   * 计算医院的综合状态（基于模块状态）
   *
   * 规则：
   * - 无模块：未运营
   * - 所有模块都是运营状态（运营中/试运营/运营调试）：运营中
   * - 部分模块是运营状态，部分是其他状态：部分运营中
   * - 有驳回/异常状态：驳回/异常
   * - 有暂停状态：运营暂停
   * - 有排期状态：运营排期
   * - 其他：未运营
   */
  getAggregatedStatus(modules: Module[]): string {
    if (modules.length === 0) return '未运营';

    // 定义运营中的状态
    const operatingStatuses = ['运营中', '试运营', '运营调试'];

    // 统计各类状态的模块数量
    const operatingCount = modules.filter(m => operatingStatuses.includes(m.status)).length;
    const rejectedCount = modules.filter(m =>
      m.status === '运营回复-回复商务' || m.status === '运营回复-回复实施'
    ).length;
    const pausedCount = modules.filter(m =>
      m.status === '暂停' || m.status === '挂起'
    ).length;
    const scheduledCount = modules.filter(m =>
      m.status === '期初排查' || m.status === '实施交付' || m.status === '已立项'
    ).length;

    // 所有模块都在运营中
    if (operatingCount === modules.length) {
      return '运营中';
    }

    // 部分模块在运营中
    if (operatingCount > 0 && operatingCount < modules.length) {
      return '部分运营中';
    }

    // 有驳回/异常
    if (rejectedCount > 0) {
      return '驳回/异常';
    }

    // 有暂停
    if (pausedCount > 0) {
      return '运营暂停';
    }

    // 有排期
    if (scheduledCount > 0) {
      return '运营排期';
    }

    return '未运营';
  }

  /**
   * 获取医院列表（包含模块信息）
   */
  async getHospitalsWithModules(filters?: {
    region?: string;
    province?: string;
    health_level?: HealthLevel;
    status?: string;
    search?: string;
    manager_id?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ hospitals: any[]; total: number }> {
    // 先获取医院列表
    let query = db('hospitals')
      .leftJoin('users', 'hospitals.manager_id', 'users.id')
      .select(
        'hospitals.*',
        'users.name as manager_name'
      );

    if (filters?.region) {
      query = query.where('hospitals.region', filters.region);
    }
    if (filters?.province) {
      query = query.where('hospitals.province', filters.province);
    }
    if (filters?.health_level) {
      query = query.where('hospitals.health_level', filters.health_level);
    }
    if (filters?.search) {
      query = query.where('hospitals.name', 'like', `%${filters.search}%`);
    }
    if (filters?.manager_id) {
      query = query.where('hospitals.manager_id', filters.manager_id);
    }

    const countQuery = db('hospitals');
    if (filters?.region) countQuery.where('region', filters.region);
    if (filters?.province) countQuery.where('province', filters.province);
    if (filters?.health_level) countQuery.where('health_level', filters.health_level);
    if (filters?.search) countQuery.where('name', 'like', `%${filters.search}%`);
    if (filters?.manager_id) countQuery.where('manager_id', filters.manager_id);

    const total = await countQuery.count('* as count').first();
    const hospitals = await query
      .orderBy('hospitals.created_at', 'desc')
      .limit(filters?.limit || 50)
      .offset(filters?.offset || 0);

    // 获取所有医院的模块
    const hospitalIds = hospitals.map(h => h.id);
    const modules = hospitalIds.length > 0
      ? await db('modules').whereIn('hospital_id', hospitalIds)
      : [];

    // 按医院ID分组模块
    const modulesByHospital: Record<string, Module[]> = {};
    modules.forEach(m => {
      if (!modulesByHospital[m.hospital_id]) {
        modulesByHospital[m.hospital_id] = [];
      }
      modulesByHospital[m.hospital_id].push(m);
    });

    // 组装结果（使用camelCase格式）
    let result = hospitals.map(h => {
      // 格式化日期为 YYYY-MM-DD
      let formattedLaunchDate = null;
      if (h.launch_date) {
        const date = new Date(h.launch_date);
        formattedLaunchDate = date.toISOString().split('T')[0];
      }

      const hospitalModules = modulesByHospital[h.id] || [];
      // 根据模块状态计算医院的聚合状态
      const calculatedStatus = this.getAggregatedStatus(hospitalModules);

      return {
        id: h.id,
        name: h.name,
        province: h.province,
        region: h.region,
        manager: {
          id: h.manager_id,
          name: h.manager_name || '未分配',
        },
        healthLevel: h.health_level,
        operationStatus: calculatedStatus,
        launchDate: formattedLaunchDate,
        modules: hospitalModules.map(m => transformModuleForApi(m)),
        aggregatedStatus: calculatedStatus,
        createdAt: h.created_at,
        updatedAt: h.updated_at,
      };
    });

    // 按状态过滤
    if (filters?.status && filters.status !== 'all') {
      result = result.filter(h => h.aggregatedStatus === filters.status);
    }

    return {
      hospitals: result,
      total: filters?.status && filters.status !== 'all' ? result.length : Number(total?.count) || 0,
    };
  }
}

export const hospitalService = new HospitalService();
