import type { Knex } from 'knex';

/**
 * 允许删除基线字段配置
 * 将所有字段的 is_system 标记改为 false，使其可以在页面上删除
 */
export async function up(knex: Knex): Promise<void> {
  // 将所有基线字段配置的 is_system 改为 false
  await knex('hospital_baseline_configs')
    .update({ is_system: false });

  console.log('All baseline field configs are now deletable (is_system = false)');
}

export async function down(knex: Knex): Promise<void> {
  // 回滚：将原始的系统预置字段恢复为 is_system = true
  const systemFields = [
    // 门诊类
    'avg_registration',
    'online_registration_baseline',
    'avg_online_outpatient',
    'outpatient_visit_baseline',
    // 住院类
    'doctor_count',
    'admission_baseline',
    'first_course_baseline',
    'discharge_baseline',
    // 体检类
    'physical_exam_total',
    // 检验类
    'avg_weekly_lab_tests',
  ];

  await knex('hospital_baseline_configs')
    .whereIn('field_key', systemFields)
    .update({ is_system: true });

  console.log('System baseline fields restored (is_system = true)');
}
