import db from '../database/connection';
import { logger } from '../app';
import { v4 as uuidv4 } from 'uuid';

// 基线字段配置类型
export interface BaselineFieldConfig {
  id: string;
  category: string;
  categoryLabel: string;
  fieldKey: string;
  fieldLabel: string;
  dataType: string;
  unit?: string;
  placeholder?: string;
  description?: string;
  isRequired: boolean;
  isSystem: boolean;
  sortOrder: number;
}

// 医院基线数据类型
export interface HospitalBaselineData {
  id: string;
  hospitalId: string;
  data: Record<string, any>;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export class HospitalBaselineService {
  /**
   * 获取所有基线字段配置
   */
  async getFieldConfigs(): Promise<BaselineFieldConfig[]> {
    const configs = await db('hospital_baseline_configs')
      .select('*')
      .orderBy('sort_order', 'asc');

    return configs.map((c: any) => ({
      id: c.id,
      category: c.category,
      categoryLabel: c.category_label,
      fieldKey: c.field_key,
      fieldLabel: c.field_label,
      dataType: c.data_type,
      unit: c.unit,
      placeholder: c.placeholder,
      description: c.description,
      isRequired: c.is_required,
      isSystem: c.is_system,
      sortOrder: c.sort_order,
    }));
  }

  /**
   * 按分类获取字段配置
   */
  async getFieldConfigsByCategory(): Promise<Record<string, BaselineFieldConfig[]>> {
    const configs = await this.getFieldConfigs();
    const grouped: Record<string, BaselineFieldConfig[]> = {};

    for (const config of configs) {
      if (!grouped[config.category]) {
        grouped[config.category] = [];
      }
      grouped[config.category].push(config);
    }

    return grouped;
  }

  /**
   * 创建基线字段配置
   */
  async createFieldConfig(data: {
    category: string;
    categoryLabel: string;
    fieldKey: string;
    fieldLabel: string;
    dataType?: string;
    unit?: string;
    placeholder?: string;
    description?: string;
    isRequired?: boolean;
  }): Promise<BaselineFieldConfig> {
    const id = uuidv4();

    // 获取最大排序号
    const maxOrder = await db('hospital_baseline_configs')
      .where('category', data.category)
      .max('sort_order as max')
      .first();

    await db('hospital_baseline_configs').insert({
      id,
      category: data.category,
      category_label: data.categoryLabel,
      field_key: data.fieldKey,
      field_label: data.fieldLabel,
      data_type: data.dataType || 'number',
      unit: data.unit,
      placeholder: data.placeholder,
      description: data.description,
      is_required: data.isRequired || false,
      is_system: false,
      sort_order: (maxOrder?.max || 0) + 1,
    });

    const config = await db('hospital_baseline_configs').where('id', id).first();
    return this.transformConfig(config);
  }

  /**
   * 更新基线字段配置
   */
  async updateFieldConfig(id: string, data: Partial<{
    fieldLabel: string;
    dataType: string;
    unit: string;
    placeholder: string;
    description: string;
    isRequired: boolean;
    sortOrder: number;
  }>): Promise<BaselineFieldConfig> {
    const existing = await db('hospital_baseline_configs').where('id', id).first();
    if (!existing) {
      throw new Error('字段配置不存在');
    }

    const updateData: any = { updated_at: new Date() };
    if (data.fieldLabel !== undefined) updateData.field_label = data.fieldLabel;
    if (data.dataType !== undefined) updateData.data_type = data.dataType;
    if (data.unit !== undefined) updateData.unit = data.unit;
    if (data.placeholder !== undefined) updateData.placeholder = data.placeholder;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.isRequired !== undefined) updateData.is_required = data.isRequired;
    if (data.sortOrder !== undefined) updateData.sort_order = data.sortOrder;

    await db('hospital_baseline_configs').where('id', id).update(updateData);

    const config = await db('hospital_baseline_configs').where('id', id).first();
    return this.transformConfig(config);
  }

  /**
   * 删除基线字段配置
   * 同时清理所有医院基线数据中对应的字段值
   */
  async deleteFieldConfig(id: string): Promise<void> {
    const existing = await db('hospital_baseline_configs').where('id', id).first();
    if (!existing) {
      throw new Error('字段配置不存在');
    }

    if (existing.is_system) {
      throw new Error('系统预置字段不可删除');
    }

    const fieldKey = existing.field_key;

    // 删除字段配置
    await db('hospital_baseline_configs').where('id', id).delete();

    // 清理所有医院基线数据中对应的字段值
    const allBaselineData = await db('hospital_baseline_data').select('*');

    for (const record of allBaselineData) {
      const data = typeof record.data === 'string' ? JSON.parse(record.data) : record.data;

      // 如果数据中包含该字段，则删除
      if (fieldKey in data) {
        delete data[fieldKey];

        // 更新数据库
        await db('hospital_baseline_data')
          .where('id', record.id)
          .update({
            data: JSON.stringify(data),
            updated_at: new Date(),
          });

        logger.info(`Removed field '${fieldKey}' from hospital baseline data: ${record.hospital_id}`);
      }
    }

    logger.info(`Deleted field config: ${existing.field_label} (${fieldKey})`);
  }

  /**
   * 获取医院基线数据
   */
  async getHospitalBaseline(hospitalId: string): Promise<HospitalBaselineData | null> {
    const data = await db('hospital_baseline_data')
      .where('hospital_id', hospitalId)
      .first();

    if (!data) {
      return null;
    }

    return {
      id: data.id,
      hospitalId: data.hospital_id,
      data: typeof data.data === 'string' ? JSON.parse(data.data) : data.data,
      createdBy: data.created_by,
      updatedBy: data.updated_by,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  /**
   * 保存医院基线数据
   */
  async saveHospitalBaseline(
    hospitalId: string,
    data: Record<string, any>,
    userId?: string
  ): Promise<HospitalBaselineData> {
    const existing = await db('hospital_baseline_data')
      .where('hospital_id', hospitalId)
      .first();

    if (existing) {
      // 更新现有数据
      await db('hospital_baseline_data')
        .where('hospital_id', hospitalId)
        .update({
          data: JSON.stringify(data),
          updated_by: userId,
          updated_at: new Date(),
        });

      logger.info(`Hospital baseline data updated for hospital: ${hospitalId}`);
    } else {
      // 创建新数据
      const id = uuidv4();
      await db('hospital_baseline_data').insert({
        id,
        hospital_id: hospitalId,
        data: JSON.stringify(data),
        created_by: userId,
        updated_by: userId,
      });

      logger.info(`Hospital baseline data created for hospital: ${hospitalId}`);
    }

    return this.getHospitalBaseline(hospitalId) as Promise<HospitalBaselineData>;
  }

  /**
   * 获取医院基线数据中的特定字段值
   * 用于模块计算时引用基线数据
   */
  async getBaselineValue(hospitalId: string, fieldKey: string): Promise<any> {
    const baseline = await this.getHospitalBaseline(hospitalId);
    if (!baseline) {
      return null;
    }
    return baseline.data[fieldKey] ?? null;
  }

  /**
   * 批量获取医院基线数据中的多个字段值
   */
  async getBaselineValues(hospitalId: string, fieldKeys: string[]): Promise<Record<string, any>> {
    const baseline = await this.getHospitalBaseline(hospitalId);
    if (!baseline) {
      return {};
    }

    const result: Record<string, any> = {};
    for (const key of fieldKeys) {
      result[key] = baseline.data[key] ?? null;
    }
    return result;
  }

  private transformConfig(config: any): BaselineFieldConfig {
    return {
      id: config.id,
      category: config.category,
      categoryLabel: config.category_label,
      fieldKey: config.field_key,
      fieldLabel: config.field_label,
      dataType: config.data_type,
      unit: config.unit,
      placeholder: config.placeholder,
      description: config.description,
      isRequired: config.is_required,
      isSystem: config.is_system,
      sortOrder: config.sort_order,
    };
  }
}

export const hospitalBaselineService = new HospitalBaselineService();
