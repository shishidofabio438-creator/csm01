// 模块定义数据访问层
import { BaseRepository } from './BaseRepository';
import db from '../database/connection';
import { v4 as uuidv4 } from 'uuid';

export interface ModuleDefinition {
  id: string;
  name: string;
  description?: string;
  sort_order: number;
  created_at?: Date;
  updated_at?: Date;
}

export class ModuleDefinitionRepository extends BaseRepository<ModuleDefinition> {
  constructor() {
    super('module_definitions');
  }

  /**
   * 获取所有模块定义（按排序顺序）
   */
  async getAllModules(): Promise<ModuleDefinition[]> {
    return this.query().orderBy('sort_order', 'asc').orderBy('created_at', 'asc');
  }

  /**
   * 根据名称查找模块
   */
  async findByName(name: string): Promise<ModuleDefinition | null> {
    const record = await this.query().where('name', name).first();
    return record || null;
  }

  /**
   * 创建模块
   */
  async createModule(data: {
    name: string;
    description?: string;
  }): Promise<ModuleDefinition> {
    const id = uuidv4();
    const maxOrder = await this.query().max('sort_order as max').first();
    const sortOrder = (maxOrder?.max || 0) + 1;

    await this.query().insert({
      id,
      name: data.name,
      description: data.description || null,
      sort_order: sortOrder,
    });

    const record = await this.query().where('id', id).first();
    return record;
  }

  /**
   * 更新模块
   */
  async updateModule(id: string, data: {
    name?: string;
    description?: string;
  }): Promise<ModuleDefinition> {
    await this.query().where('id', id).update({
      ...data,
      updated_at: new Date(),
    });
    const record = await this.query().where('id', id).first();
    return record;
  }

  /**
   * 获取模块关联的项目数量
   * 通过 modules 表统计
   */
  async getLinkedProjectCount(moduleName: string): Promise<number> {
    const count = await db('modules')
      .where('name', moduleName)
      .countDistinct('hospital_id as count')
      .first();
    return Number(count?.count) || 0;
  }

  /**
   * 获取模块关联的医院列表
   */
  async getLinkedHospitals(moduleName: string): Promise<{ id: string; name: string; region: string }[]> {
    const hospitals = await db('modules')
      .join('hospitals', 'modules.hospital_id', 'hospitals.id')
      .where('modules.name', moduleName)
      .select('hospitals.id', 'hospitals.name', 'hospitals.region')
      .distinct();
    return hospitals;
  }

  /**
   * 删除模块（仅限未被使用的模块）
   */
  async deleteModule(id: string): Promise<{ success: boolean; message?: string }> {
    const module = await this.findById(id);
    if (!module) {
      return { success: false, message: '模块不存在' };
    }

    const linkedCount = await this.getLinkedProjectCount(module.name);
    if (linkedCount > 0) {
      return { success: false, message: `该模块已关联 ${linkedCount} 个项目，无法删除` };
    }

    await this.delete(id);
    return { success: true };
  }
}

export const moduleDefinitionRepository = new ModuleDefinitionRepository();
