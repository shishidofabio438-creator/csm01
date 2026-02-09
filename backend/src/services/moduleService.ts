import db from '../database/connection';
import { Module, ModuleStatus, AcceptanceStatus } from '../types';
import { logger } from '../app';
import { v4 as uuidv4 } from 'uuid';

export class ModuleService {
  /**
   * 获取医院的所有模块
   */
  async getModulesByHospital(hospitalId: string, filters?: {
    status?: ModuleStatus;
    acceptance_status?: AcceptanceStatus;
    limit?: number;
    offset?: number;
  }): Promise<{ modules: Module[]; total: number }> {
    let query = db('modules').where('hospital_id', hospitalId);

    if (filters?.status) {
      query = query.where('status', filters.status);
    }
    if (filters?.acceptance_status) {
      query = query.where('acceptance_status', filters.acceptance_status);
    }

    const total = await query.clone().count('* as count').first();
    const modules = await query
      .orderBy('created_at', 'desc')
      .limit(filters?.limit || 50)
      .offset(filters?.offset || 0);

    return {
      modules,
      total: Number(total?.count) || 0,
    };
  }

  /**
   * 获取模块详情
   */
  async getModuleById(id: string): Promise<Module | null> {
    const module = await db('modules').where('id', id).first();
    return module || null;
  }

  /**
   * 创建模块
   */
  async createModule(data: Omit<Module, 'id' | 'created_at' | 'updated_at'>): Promise<Module> {
    const id = uuidv4();

    // 转换日期格式：ISO datetime -> YYYY-MM-DD
    const startDate = data.start_date ? new Date(data.start_date).toISOString().split('T')[0] : null;

    await db('modules')
      .insert({
        id,
        ...data,
        start_date: startDate,
        acceptance_status: data.acceptance_status || 'pending',
      });

    // MySQL 不支持 returning，需要单独查询
    const module = await db('modules').where('id', id).first();

    logger.info(`Module created: ${module.name} in hospital ${module.hospital_id}`);
    return module;
  }

  /**
   * 更新模块
   */
  async updateModule(id: string, data: Partial<Module>): Promise<Module> {
    const updated = await db('modules')
      .where('id', id)
      .update(data);

    if (!updated) {
      throw new Error('Module not found');
    }

    // MySQL 不支持 returning，需要单独查询
    const module = await db('modules').where('id', id).first();

    logger.info(`Module updated: ${module.name}`);
    return module;
  }

  /**
   * 删除模块
   */
  async deleteModule(id: string): Promise<void> {
    // 先获取模块信息
    const module = await db('modules').where('id', id).first();
    if (!module) {
      throw new Error('Module not found');
    }

    // 检查该模块名称是否已配置字段（在 module_field_configs 表中）
    const fieldConfigCount = await db('module_field_configs')
      .where('module_name', module.name)
      .count('* as count')
      .first();

    if (fieldConfigCount && Number(fieldConfigCount.count) > 0) {
      throw new Error(`模块"${module.name}"已配置数据录入字段，不能删除`);
    }

    // 检查该模块是否有已录入的数据（在 module_data 表中）
    const moduleDataCount = await db('module_data')
      .where('hospital_id', module.hospital_id)
      .where('module_name', module.name)
      .count('* as count')
      .first();

    if (moduleDataCount && Number(moduleDataCount.count) > 0) {
      throw new Error(`模块"${module.name}"已有录入数据，不能删除`);
    }

    const result = await db('modules').where('id', id).delete();
    if (result === 0) {
      throw new Error('Module not found');
    }
    logger.info(`Module deleted: ${id}`);
  }

  /**
   * 计算综合状态（基于模块状态）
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
   * 获取模块的验收状态统计
   */
  async getAcceptanceStats(hospitalId: string): Promise<{
    accepted: number;
    pending: number;
    not_started: number;
  }> {
    const stats = await db('modules')
      .where('hospital_id', hospitalId)
      .select('acceptance_status')
      .count('* as count')
      .groupBy('acceptance_status');

    const result = {
      accepted: 0,
      pending: 0,
      not_started: 0,
    };

    stats.forEach((stat: any) => {
      result[stat.acceptance_status as keyof typeof result] = stat.count;
    });

    return result;
  }
}

export const moduleService = new ModuleService();
