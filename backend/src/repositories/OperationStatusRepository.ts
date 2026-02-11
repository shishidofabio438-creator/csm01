// 运营状态数据访问层
import { BaseRepository } from './BaseRepository';
import db from '../database/connection';
import { v4 as uuidv4 } from 'uuid';

export interface OperationStatus {
  id: string;
  value: string;
  label: string;
  color: string;
  color_key: string;
  is_system: boolean;
  sort_order: number;
  created_at?: Date;
  updated_at?: Date;
}

export class OperationStatusRepository extends BaseRepository<OperationStatus> {
  constructor() {
    super('operation_statuses');
  }

  /**
   * 获取所有运营状态（按排序顺序）
   */
  async getAllStatuses(): Promise<OperationStatus[]> {
    return this.query().orderBy('sort_order', 'asc').orderBy('created_at', 'asc');
  }

  /**
   * 获取系统预置状态
   */
  async getSystemStatuses(): Promise<OperationStatus[]> {
    return this.query().where('is_system', true).orderBy('sort_order', 'asc');
  }

  /**
   * 获取自定义状态
   */
  async getCustomStatuses(): Promise<OperationStatus[]> {
    return this.query().where('is_system', false).orderBy('created_at', 'asc');
  }

  /**
   * 根据value查找状态
   */
  async findByValue(value: string): Promise<OperationStatus | null> {
    const record = await this.query().where('value', value).first();
    return record || null;
  }

  /**
   * 创建自定义状态
   */
  async createStatus(data: {
    value: string;
    label: string;
    color: string;
    color_key: string;
  }): Promise<OperationStatus> {
    const id = uuidv4();
    const maxOrder = await this.query().max('sort_order as max').first();
    const sortOrder = (maxOrder?.max || 0) + 1;

    await this.query().insert({
      id,
      value: data.value,
      label: data.label,
      color: data.color,
      color_key: data.color_key,
      is_system: false,
      sort_order: sortOrder,
    });

    const record = await this.query().where('id', id).first();
    return record;
  }

  /**
   * 更新状态
   */
  async updateStatus(id: string, data: {
    label?: string;
    color?: string;
    color_key?: string;
  }): Promise<OperationStatus> {
    // 同时更新value为label（保持一致）
    const updateData: any = { ...data, updated_at: new Date() };
    if (data.label) {
      updateData.value = data.label;
    }

    await this.query().where('id', id).update(updateData);
    const record = await this.query().where('id', id).first();
    return record;
  }

  /**
   * 检查状态是否被模块使用
   */
  async isStatusInUse(statusId: string): Promise<boolean> {
    const status = await this.findById(statusId);
    if (!status) return false;

    const count = await db('modules')
      .where('status', status.value)
      .count('* as count')
      .first();

    return Number(count?.count) > 0;
  }

  /**
   * 获取使用该状态的医院数量和模块数量
   */
  async getUsageCount(statusId: string): Promise<{ hospitals: number; modules: number }> {
    const status = await this.findById(statusId);
    if (!status) return { hospitals: 0, modules: 0 };

    // 统计使用该状态的模块数量
    const moduleCount = await db('modules')
      .where('status', status.value)
      .count('* as count')
      .first();

    // 统计有模块使用该状态的医院数量
    const hospitalCount = await db('modules')
      .where('status', status.value)
      .countDistinct('hospital_id as count')
      .first();

    return {
      hospitals: Number(hospitalCount?.count) || 0,
      modules: Number(moduleCount?.count) || 0,
    };
  }

  /**
   * 删除状态（仅限自定义状态且未被使用）
   */
  async deleteStatus(id: string): Promise<{ success: boolean; message?: string }> {
    const status = await this.findById(id);
    if (!status) {
      return { success: false, message: '状态不存在' };
    }

    if (status.is_system) {
      return { success: false, message: '系统预置状态不可删除' };
    }

    const inUse = await this.isStatusInUse(id);
    if (inUse) {
      const usage = await this.getUsageCount(id);
      return {
        success: false,
        message: `该状态已被 ${usage.hospitals} 个医院的 ${usage.modules} 个模块使用，无法删除`
      };
    }

    await this.delete(id);
    return { success: true };
  }
}

export const operationStatusRepository = new OperationStatusRepository();
