import type { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';

/**
 * 创建医院基线数据表
 *
 * 医院基线数据是医院级别的初始化数据，作为各模块计算的分母或参考值
 * 分为4大类：门诊类、住院类、体检类、检验类
 */
export async function up(knex: Knex): Promise<void> {
  // 创建医院基线字段配置表
  await knex.schema.createTable('hospital_baseline_configs', (table) => {
    table.uuid('id').primary();
    table.string('category', 50).notNullable(); // 分类：outpatient(门诊类), inpatient(住院类), physical_exam(体检类), laboratory(检验类)
    table.string('category_label', 50).notNullable(); // 分类显示名称
    table.string('field_key', 100).notNullable(); // 字段标识
    table.string('field_label', 100).notNullable(); // 字段显示名称
    table.string('data_type', 20).notNullable().defaultTo('number'); // 数据类型
    table.string('unit', 20); // 单位
    table.string('placeholder', 200); // 输入提示
    table.string('description', 500); // 字段说明
    table.boolean('is_required').defaultTo(false);
    table.boolean('is_system').defaultTo(false); // 系统预置字段不可删除
    table.integer('sort_order').defaultTo(0);
    table.timestamps(true, true);

    table.unique(['category', 'field_key']);
  });

  // 创建医院基线数据表
  await knex.schema.createTable('hospital_baseline_data', (table) => {
    table.uuid('id').primary();
    table.uuid('hospital_id').notNullable().references('id').inTable('hospitals').onDelete('CASCADE');
    table.json('data').notNullable(); // 存储所有基线数据 { field_key: value }
    table.uuid('created_by').references('id').inTable('users').onDelete('SET NULL');
    table.uuid('updated_by').references('id').inTable('users').onDelete('SET NULL');
    table.timestamps(true, true);

    table.unique(['hospital_id']);
  });

  // 插入系统预置的基线字段配置
  const baselineConfigs = [
    // 门诊类
    { category: 'outpatient', category_label: '门诊类', field_key: 'avg_registration', field_label: '平均挂号量', data_type: 'number', unit: '人次/周', description: '医院每周平均挂号量', is_required: true, is_system: true, sort_order: 1 },
    { category: 'outpatient', category_label: '门诊类', field_key: 'online_registration_baseline', field_label: '线上挂号量（基线）', data_type: 'number', unit: '人次/周', description: '线上挂号的基线数量', is_required: false, is_system: true, sort_order: 2 },
    { category: 'outpatient', category_label: '门诊类', field_key: 'avg_online_outpatient', field_label: '平均门诊量（线上）', data_type: 'number', unit: '人次/周', description: '线上门诊的平均数量', is_required: false, is_system: true, sort_order: 3 },
    { category: 'outpatient', category_label: '门诊类', field_key: 'outpatient_visit_baseline', field_label: '门诊接诊量（基线）', data_type: 'number', unit: '人次/周', description: '门诊接诊的基线数量', is_required: false, is_system: true, sort_order: 4 },

    // 住院类
    { category: 'inpatient', category_label: '住院类', field_key: 'doctor_count', field_label: '医生量', data_type: 'number', unit: '人', description: '用于计算医生使用率', is_required: true, is_system: true, sort_order: 5 },
    { category: 'inpatient', category_label: '住院类', field_key: 'admission_baseline', field_label: '入院量（基线）', data_type: 'number', unit: '人次/周', description: '每周入院的基线数量', is_required: false, is_system: true, sort_order: 6 },
    { category: 'inpatient', category_label: '住院类', field_key: 'first_course_baseline', field_label: '首程量（基线）', data_type: 'number', unit: '份/周', description: '应写首程病历数量', is_required: false, is_system: true, sort_order: 7 },
    { category: 'inpatient', category_label: '住院类', field_key: 'discharge_baseline', field_label: '出院量（基线）', data_type: 'number', unit: '人次/周', description: '每周出院的基线数量', is_required: false, is_system: true, sort_order: 8 },

    // 体检类
    { category: 'physical_exam', category_label: '体检类', field_key: 'physical_exam_total', field_label: '体检总量/总检任务量', data_type: 'number', unit: '人次/周', description: 'AI总检报告使用率的分母', is_required: false, is_system: true, sort_order: 9 },

    // 检验类
    { category: 'laboratory', category_label: '检验类', field_key: 'avg_weekly_lab_tests', field_label: '平均周检验量', data_type: 'number', unit: '次/周', description: '每周平均检验数量', is_required: false, is_system: true, sort_order: 10 },
  ];

  for (const config of baselineConfigs) {
    await knex('hospital_baseline_configs').insert({
      id: uuidv4(),
      ...config,
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('hospital_baseline_data');
  await knex.schema.dropTableIfExists('hospital_baseline_configs');
}
