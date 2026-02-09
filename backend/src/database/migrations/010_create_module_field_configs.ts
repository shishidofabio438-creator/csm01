import type { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';

export async function up(knex: Knex): Promise<void> {
  // 先删除可能存在的表（处理迁移失败后的残留）
  await knex.schema.dropTableIfExists('module_data');
  await knex.schema.dropTableIfExists('module_field_configs');

  // 创建模块字段配置表
  await knex.schema.createTable('module_field_configs', (table) => {
    table.uuid('id').primary();
    table.string('module_name', 100).notNullable().comment('模块名称');
    table.enum('field_type', ['baseline', 'weekly']).notNullable().comment('字段用途：baseline=数据初始化, weekly=周数据录入');
    table.string('field_key', 100).notNullable().comment('字段标识');
    table.string('field_label', 100).notNullable().comment('显示名称');
    table.enum('data_type', ['number', 'text', 'percentage', 'date']).defaultTo('number').comment('数据类型');
    table.boolean('is_required').defaultTo(false).comment('是否必填');
    table.boolean('is_auto_calculated').defaultTo(false).comment('是否自动计算');
    table.string('calculation_formula', 500).nullable().comment('计算公式');
    table.string('depends_on', 500).nullable().comment('依赖字段（逗号分隔）');
    table.integer('sort_order').defaultTo(0).comment('排序');
    table.string('default_value', 255).nullable().comment('默认值');
    table.string('placeholder', 255).nullable().comment('输入提示');
    table.string('unit', 50).nullable().comment('单位');
    table.boolean('is_system').defaultTo(false).comment('是否系统预置');
    table.timestamps(true, true);

    // 唯一约束：同一模块同一字段用途下字段标识唯一
    table.unique(['module_name', 'field_type', 'field_key']);
  });

  // 创建模块数据表（使用 JSON 存储动态字段数据）
  await knex.schema.createTable('module_data', (table) => {
    table.uuid('id').primary();
    table.uuid('hospital_id').notNullable().references('id').inTable('hospitals').onDelete('CASCADE');
    table.string('module_name', 100).notNullable().comment('模块名称');
    table.enum('data_type', ['baseline', 'weekly']).notNullable().comment('数据类型');
    table.integer('year').nullable().comment('年份（周数据用）');
    table.integer('week_number').nullable().comment('周数（周数据用）');
    table.json('data').notNullable().comment('动态字段数据');
    table.uuid('created_by').nullable().references('id').inTable('users').onDelete('SET NULL');
    table.timestamps(true, true);

    // 索引：使用简短的索引名
    table.index(['hospital_id', 'module_name', 'data_type'], 'idx_module_data_lookup');
    table.index(['hospital_id', 'module_name', 'year', 'week_number'], 'idx_module_data_weekly');
  });

  // 插入预问诊模块的默认字段配置
  const preDiagnosisBaselineFields = [
    { field_key: 'daily_registration', field_label: '日均挂号量', data_type: 'number', is_required: true, sort_order: 1, unit: '人' },
    { field_key: 'weekly_registration', field_label: '周挂号量', data_type: 'number', is_auto_calculated: true, calculation_formula: 'daily_registration * 7', depends_on: 'daily_registration', sort_order: 2, unit: '人' },
    { field_key: 'monthly_registration', field_label: '月挂号量', data_type: 'number', is_auto_calculated: true, calculation_formula: 'daily_registration * 30', depends_on: 'daily_registration', sort_order: 3, unit: '人' },
  ];

  const preDiagnosisWeeklyFields = [
    { field_key: 'department_clicks', field_label: '科室入口点击量（人数）', data_type: 'number', is_required: true, sort_order: 1, unit: '人' },
    { field_key: 'usage_rate', field_label: '用户端使用率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(department_clicks / baseline.weekly_registration) * 100', depends_on: 'department_clicks,baseline.weekly_registration', sort_order: 2, unit: '%' },
    { field_key: 'inquiry_count', field_label: '问询量', data_type: 'number', is_required: true, sort_order: 3, unit: '人' },
    { field_key: 'fill_rate', field_label: '填写率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(inquiry_count / department_clicks) * 100', depends_on: 'inquiry_count,department_clicks', sort_order: 4, unit: '%' },
    { field_key: 'completed_count', field_label: '完成人数', data_type: 'number', is_required: true, sort_order: 5, unit: '人' },
    { field_key: 'completion_rate', field_label: '完成率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(completed_count / inquiry_count) * 100', depends_on: 'completed_count,inquiry_count', sort_order: 6, unit: '%' },
  ];

  // 插入预问诊基线字段配置
  for (const field of preDiagnosisBaselineFields) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: '预问诊',
      field_type: 'baseline',
      is_system: true,
      ...field,
    });
  }

  // 插入预问诊周数据字段配置
  for (const field of preDiagnosisWeeklyFields) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: '预问诊',
      field_type: 'weekly',
      is_system: true,
      ...field,
    });
  }

  // 插入病历质控模块的默认字段配置
  const medicalRecordBaselineFields = [
    { field_key: 'daily_records', field_label: '日均病历数', data_type: 'number', is_required: true, sort_order: 1, unit: '份' },
    { field_key: 'weekly_records', field_label: '周病历数', data_type: 'number', is_auto_calculated: true, calculation_formula: 'daily_records * 7', depends_on: 'daily_records', sort_order: 2, unit: '份' },
  ];

  const medicalRecordWeeklyFields = [
    { field_key: 'total_records', field_label: '病历总数', data_type: 'number', is_required: true, sort_order: 1, unit: '份' },
    { field_key: 'checked_records', field_label: '质控病历数', data_type: 'number', is_required: true, sort_order: 2, unit: '份' },
    { field_key: 'check_rate', field_label: '质控率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(checked_records / total_records) * 100', depends_on: 'checked_records,total_records', sort_order: 3, unit: '%' },
    { field_key: 'problem_records', field_label: '问题病历数', data_type: 'number', is_required: true, sort_order: 4, unit: '份' },
    { field_key: 'problem_rate', field_label: '问题率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(problem_records / checked_records) * 100', depends_on: 'problem_records,checked_records', sort_order: 5, unit: '%' },
  ];

  // 插入病历质控基线字段配置
  for (const field of medicalRecordBaselineFields) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: '病历质控',
      field_type: 'baseline',
      is_system: true,
      ...field,
    });
  }

  // 插入病历质控周数据字段配置
  for (const field of medicalRecordWeeklyFields) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: '病历质控',
      field_type: 'weekly',
      is_system: true,
      ...field,
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('module_data');
  await knex.schema.dropTableIfExists('module_field_configs');
}
