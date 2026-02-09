import db from '../database/connection';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../app';
import { dashboardStatsService } from './dashboardStatsService';

// 字段配置类型
export interface ModuleFieldConfig {
  id: string;
  moduleName: string;
  fieldType: 'baseline' | 'weekly';
  fieldKey: string;
  fieldLabel: string;
  dataType: 'number' | 'text' | 'percentage' | 'date';
  isRequired: boolean;
  isAutoCalculated: boolean;
  calculationFormula?: string;
  dependsOn?: string;
  sortOrder: number;
  defaultValue?: string;
  placeholder?: string;
  unit?: string;
  isSystem: boolean;
}

// 模块数据类型
export interface ModuleData {
  id: string;
  hospitalId: string;
  moduleName: string;
  dataType: 'baseline' | 'weekly';
  year?: number;
  weekNumber?: number;
  data: Record<string, any>;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

// 数据库行转换为 API 格式
function transformFieldConfigForApi(row: any): ModuleFieldConfig {
  return {
    id: row.id,
    moduleName: row.module_name,
    fieldType: row.field_type,
    fieldKey: row.field_key,
    fieldLabel: row.field_label,
    dataType: row.data_type,
    isRequired: Boolean(row.is_required),
    isAutoCalculated: Boolean(row.is_auto_calculated),
    calculationFormula: row.calculation_formula,
    dependsOn: row.depends_on,
    sortOrder: row.sort_order,
    defaultValue: row.default_value,
    placeholder: row.placeholder,
    unit: row.unit,
    isSystem: Boolean(row.is_system),
  };
}

function transformModuleDataForApi(row: any): ModuleData {
  return {
    id: row.id,
    hospitalId: row.hospital_id,
    moduleName: row.module_name,
    dataType: row.data_type,
    year: row.year,
    weekNumber: row.week_number,
    data: typeof row.data === 'string' ? JSON.parse(row.data) : row.data,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class ModuleFieldService {
  // ==================== 字段配置管理 ====================

  /**
   * 获取所有模块名称列表
   */
  async getModuleNames(): Promise<string[]> {
    const rows = await db('module_field_configs')
      .distinct('module_name')
      .orderBy('module_name');
    return rows.map((r: any) => r.module_name);
  }

  /**
   * 获取模块的字段配置
   */
  async getFieldConfigs(moduleName: string, fieldType?: 'baseline' | 'weekly'): Promise<ModuleFieldConfig[]> {
    let query = db('module_field_configs')
      .where('module_name', moduleName)
      .orderBy('sort_order');

    if (fieldType) {
      query = query.where('field_type', fieldType);
    }

    const rows = await query;
    return rows.map(transformFieldConfigForApi);
  }

  /**
   * 获取所有字段配置（按模块分组）
   */
  async getAllFieldConfigs(): Promise<Record<string, { baseline: ModuleFieldConfig[]; weekly: ModuleFieldConfig[] }>> {
    const rows = await db('module_field_configs').orderBy(['module_name', 'field_type', 'sort_order']);

    const result: Record<string, { baseline: ModuleFieldConfig[]; weekly: ModuleFieldConfig[] }> = {};

    for (const row of rows) {
      const config = transformFieldConfigForApi(row);
      if (!result[config.moduleName]) {
        result[config.moduleName] = { baseline: [], weekly: [] };
      }
      result[config.moduleName][config.fieldType].push(config);
    }

    return result;
  }

  /**
   * 创建字段配置
   */
  async createFieldConfig(data: Partial<Omit<ModuleFieldConfig, 'id' | 'isSystem'>> & { moduleName: string; fieldType: 'baseline' | 'weekly'; fieldKey: string; fieldLabel: string }): Promise<ModuleFieldConfig> {
    const id = uuidv4();

    // 获取最大排序号
    const maxOrder = await db('module_field_configs')
      .where('module_name', data.moduleName)
      .where('field_type', data.fieldType)
      .max('sort_order as max')
      .first();

    const sortOrder = data.sortOrder || (maxOrder?.max || 0) + 1;

    await db('module_field_configs').insert({
      id,
      module_name: data.moduleName,
      field_type: data.fieldType,
      field_key: data.fieldKey,
      field_label: data.fieldLabel,
      data_type: data.dataType || 'number',
      is_required: data.isRequired || false,
      is_auto_calculated: data.isAutoCalculated || false,
      calculation_formula: data.calculationFormula,
      depends_on: data.dependsOn,
      sort_order: sortOrder,
      default_value: data.defaultValue,
      placeholder: data.placeholder,
      unit: data.unit,
      is_system: false,
    });

    const row = await db('module_field_configs').where('id', id).first();
    logger.info(`Field config created: ${data.moduleName}.${data.fieldKey}`);
    return transformFieldConfigForApi(row);
  }

  /**
   * 更新字段配置
   */
  async updateFieldConfig(id: string, data: Partial<ModuleFieldConfig>): Promise<ModuleFieldConfig> {
    const existing = await db('module_field_configs').where('id', id).first();
    if (!existing) {
      throw new Error('字段配置不存在');
    }

    const updateData: any = { updated_at: new Date() };
    if (data.fieldLabel !== undefined) updateData.field_label = data.fieldLabel;
    if (data.dataType !== undefined) updateData.data_type = data.dataType;
    if (data.isRequired !== undefined) updateData.is_required = data.isRequired;
    if (data.isAutoCalculated !== undefined) updateData.is_auto_calculated = data.isAutoCalculated;
    if (data.calculationFormula !== undefined) updateData.calculation_formula = data.calculationFormula;
    if (data.dependsOn !== undefined) updateData.depends_on = data.dependsOn;
    if (data.sortOrder !== undefined) updateData.sort_order = data.sortOrder;
    if (data.defaultValue !== undefined) updateData.default_value = data.defaultValue;
    if (data.placeholder !== undefined) updateData.placeholder = data.placeholder;
    if (data.unit !== undefined) updateData.unit = data.unit;

    await db('module_field_configs').where('id', id).update(updateData);

    const row = await db('module_field_configs').where('id', id).first();
    logger.info(`Field config updated: ${row.module_name}.${row.field_key}`);
    return transformFieldConfigForApi(row);
  }

  /**
   * 删除字段配置
   */
  async deleteFieldConfig(id: string): Promise<void> {
    const existing = await db('module_field_configs').where('id', id).first();
    if (!existing) {
      throw new Error('字段配置不存在');
    }

    if (existing.is_system) {
      throw new Error('系统预置字段不可删除');
    }

    await db('module_field_configs').where('id', id).delete();
    logger.info(`Field config deleted: ${existing.module_name}.${existing.field_key}`);
  }

  // ==================== 模块数据管理 ====================

  /**
   * 获取基线数据
   */
  async getBaselineData(hospitalId: string, moduleName: string): Promise<ModuleData | null> {
    const row = await db('module_data')
      .where('hospital_id', hospitalId)
      .where('module_name', moduleName)
      .where('data_type', 'baseline')
      .first();

    return row ? transformModuleDataForApi(row) : null;
  }

  /**
   * 保存基线数据（创建或更新）
   */
  async saveBaselineData(
    hospitalId: string,
    moduleName: string,
    data: Record<string, any>,
    userId?: string
  ): Promise<ModuleData> {
    // 获取字段配置，用于自动计算
    const fieldConfigs = await this.getFieldConfigs(moduleName, 'baseline');
    const calculatedData = this.calculateFields(data, fieldConfigs);

    const existing = await db('module_data')
      .where('hospital_id', hospitalId)
      .where('module_name', moduleName)
      .where('data_type', 'baseline')
      .first();

    if (existing) {
      await db('module_data')
        .where('id', existing.id)
        .update({
          data: JSON.stringify(calculatedData),
          updated_at: new Date(),
        });

      const row = await db('module_data').where('id', existing.id).first();
      logger.info(`Baseline data updated: ${hospitalId}/${moduleName}`);
      return transformModuleDataForApi(row);
    } else {
      const id = uuidv4();
      await db('module_data').insert({
        id,
        hospital_id: hospitalId,
        module_name: moduleName,
        data_type: 'baseline',
        data: JSON.stringify(calculatedData),
        created_by: userId,
      });

      const row = await db('module_data').where('id', id).first();
      logger.info(`Baseline data created: ${hospitalId}/${moduleName}`);
      return transformModuleDataForApi(row);
    }
  }

  /**
   * 获取周数据列表
   */
  async getWeeklyData(
    hospitalId: string,
    moduleName: string,
    options?: { year?: number; weekNumber?: number; limit?: number; offset?: number }
  ): Promise<{ data: ModuleData[]; total: number }> {
    let query = db('module_data')
      .where('hospital_id', hospitalId)
      .where('module_name', moduleName)
      .where('data_type', 'weekly');

    if (options?.year) {
      query = query.where('year', options.year);
    }
    if (options?.weekNumber) {
      query = query.where('week_number', options.weekNumber);
    }

    const countResult = await query.clone().count('* as count').first();
    const total = Number(countResult?.count) || 0;

    const rows = await query
      .orderBy([{ column: 'year', order: 'desc' }, { column: 'week_number', order: 'desc' }])
      .limit(options?.limit || 50)
      .offset(options?.offset || 0);

    return {
      data: rows.map(transformModuleDataForApi),
      total,
    };
  }

  /**
   * 保存周数据（创建或更新）
   */
  async saveWeeklyData(
    hospitalId: string,
    moduleName: string,
    year: number,
    weekNumber: number,
    data: Record<string, any>,
    userId?: string
  ): Promise<ModuleData> {
    // 获取基线数据用于计算
    const baseline = await this.getBaselineData(hospitalId, moduleName);

    // 获取字段配置，用于自动计算
    const fieldConfigs = await this.getFieldConfigs(moduleName, 'weekly');
    const calculatedData = this.calculateFields(data, fieldConfigs, baseline?.data);

    const existing = await db('module_data')
      .where('hospital_id', hospitalId)
      .where('module_name', moduleName)
      .where('data_type', 'weekly')
      .where('year', year)
      .where('week_number', weekNumber)
      .first();

    if (existing) {
      await db('module_data')
        .where('id', existing.id)
        .update({
          data: JSON.stringify(calculatedData),
          updated_at: new Date(),
        });

      const row = await db('module_data').where('id', existing.id).first();
      logger.info(`Weekly data updated: ${hospitalId}/${moduleName}/${year}-W${weekNumber}`);

      // 异步更新统计数据（不阻塞返回）
      dashboardStatsService.updateModuleStats(hospitalId, moduleName, year, weekNumber).catch(err => {
        logger.error('Failed to update dashboard stats:', err);
      });

      return transformModuleDataForApi(row);
    } else {
      const id = uuidv4();
      await db('module_data').insert({
        id,
        hospital_id: hospitalId,
        module_name: moduleName,
        data_type: 'weekly',
        year,
        week_number: weekNumber,
        data: JSON.stringify(calculatedData),
        created_by: userId,
      });

      const row = await db('module_data').where('id', id).first();
      logger.info(`Weekly data created: ${hospitalId}/${moduleName}/${year}-W${weekNumber}`);

      // 异步更新统计数据（不阻塞返回）
      dashboardStatsService.updateModuleStats(hospitalId, moduleName, year, weekNumber).catch(err => {
        logger.error('Failed to update dashboard stats:', err);
      });

      return transformModuleDataForApi(row);
    }
  }

  /**
   * 删除周数据
   */
  async deleteWeeklyData(id: string): Promise<void> {
    const existing = await db('module_data').where('id', id).first();
    if (!existing) {
      throw new Error('数据不存在');
    }

    await db('module_data').where('id', id).delete();
    logger.info(`Weekly data deleted: ${id}`);
  }

  /**
   * 获取医院所有模块的基线数据
   */
  async getAllBaselineData(hospitalId: string): Promise<Record<string, ModuleData>> {
    const rows = await db('module_data')
      .where('hospital_id', hospitalId)
      .where('data_type', 'baseline');

    const result: Record<string, ModuleData> = {};
    for (const row of rows) {
      const data = transformModuleDataForApi(row);
      result[data.moduleName] = data;
    }
    return result;
  }

  // ==================== 辅助方法 ====================

  /**
   * 根据字段配置计算自动计算字段
   */
  private calculateFields(
    inputData: Record<string, any>,
    fieldConfigs: ModuleFieldConfig[],
    baselineData?: Record<string, any>
  ): Record<string, any> {
    const result = { ...inputData };

    // 按排序顺序处理，确保依赖字段先计算
    const sortedConfigs = [...fieldConfigs].sort((a, b) => a.sortOrder - b.sortOrder);

    for (const config of sortedConfigs) {
      if (config.isAutoCalculated && config.calculationFormula) {
        try {
          const value = this.evaluateFormula(config.calculationFormula, result, baselineData);
          if (value !== null && !isNaN(value)) {
            // 百分比保留2位小数
            result[config.fieldKey] = config.dataType === 'percentage'
              ? Math.round(value * 100) / 100
              : Math.round(value);
          }
        } catch (error) {
          logger.warn(`Failed to calculate ${config.fieldKey}: ${error}`);
        }
      }
    }

    return result;
  }

  /**
   * 计算公式求值
   * 支持的格式：
   * - 简单运算：field1 * 7
   * - 百分比：(field1 / field2) * 100
   * - 引用基线：baseline.weekly_registration
   */
  private evaluateFormula(
    formula: string,
    data: Record<string, any>,
    baselineData?: Record<string, any>
  ): number | null {
    try {
      // 替换字段引用为实际值
      let expression = formula;

      // 替换 baseline.xxx 引用
      expression = expression.replace(/baseline\.(\w+)/g, (_, key) => {
        const value = baselineData?.[key];
        return value !== undefined ? String(value) : '0';
      });

      // 替换普通字段引用
      expression = expression.replace(/([a-zA-Z_]\w*)/g, (match) => {
        if (match === 'baseline') return match;
        const value = data[match];
        return value !== undefined ? String(value) : '0';
      });

      // 安全求值（只允许数字和基本运算符）
      if (!/^[\d\s+\-*/().]+$/.test(expression)) {
        logger.warn(`Invalid formula expression: ${expression}`);
        return null;
      }

      // eslint-disable-next-line no-eval
      const result = eval(expression);
      return typeof result === 'number' && isFinite(result) ? result : null;
    } catch (error) {
      logger.warn(`Formula evaluation error: ${formula}`, error);
      return null;
    }
  }
}

export const moduleFieldService = new ModuleFieldService();
