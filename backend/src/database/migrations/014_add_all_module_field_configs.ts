import type { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';

/**
 * 添加所有产品模块的字段配置
 * 包括：预问诊（补充）、分导诊、智慧检验、门诊病历生成、住院病历质控、病情分析、住院病历生成、AI总检
 */
export async function up(knex: Knex): Promise<void> {
  // ==================== 1. 预问诊 - 补充缺失字段 ====================
  const preDiagnosisWeeklyFieldsToAdd = [
    {
      field_key: 'sent_to_doctor_count',
      field_label: '发送医生人数',
      data_type: 'number',
      is_required: true,
      sort_order: 7,
      unit: '人'
    },
    {
      field_key: 'sent_rate',
      field_label: '发送率',
      data_type: 'percentage',
      is_auto_calculated: true,
      calculation_formula: '(sent_to_doctor_count / completed_count) * 100',
      depends_on: 'sent_to_doctor_count,completed_count',
      sort_order: 8,
      unit: '%'
    },
  ];

  for (const field of preDiagnosisWeeklyFieldsToAdd) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: '预问诊',
      field_type: 'weekly',
      is_system: true,
      ...field,
    });
  }

  // ==================== 2. 分导诊 ====================
  const triageBaselineFields = [
    { field_key: 'daily_outpatient', field_label: '日均门诊量', data_type: 'number', is_required: true, sort_order: 1, unit: '人' },
    { field_key: 'weekly_outpatient', field_label: '周门诊量', data_type: 'number', is_auto_calculated: true, calculation_formula: 'daily_outpatient * 7', depends_on: 'daily_outpatient', sort_order: 2, unit: '人' },
  ];

  const triageWeeklyFields = [
    { field_key: 'total_usage', field_label: '分导诊总使用量', data_type: 'number', is_required: true, sort_order: 1, unit: '人次' },
    { field_key: 'total_usage_rate', field_label: '分导诊总使用率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(total_usage / baseline.weekly_outpatient) * 100', depends_on: 'total_usage,baseline.weekly_outpatient', sort_order: 2, unit: '%' },
    { field_key: 'usage_count', field_label: '分导诊使用量', data_type: 'number', is_required: true, sort_order: 3, unit: '人次' },
    { field_key: 'usage_rate', field_label: '分导诊使用率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(usage_count / baseline.weekly_outpatient) * 100', depends_on: 'usage_count,baseline.weekly_outpatient', sort_order: 4, unit: '%' },
    { field_key: 'click_count', field_label: '分导诊点击量', data_type: 'number', is_required: true, sort_order: 5, unit: '人次' },
    { field_key: 'dialog_count', field_label: '分导诊对话量', data_type: 'number', is_required: true, sort_order: 6, unit: '人次' },
    { field_key: 'department_recommend_count', field_label: '完成科室推荐量', data_type: 'number', is_required: true, sort_order: 7, unit: '人次' },
    { field_key: 'completion_rate', field_label: '分导诊完成率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(department_recommend_count / dialog_count) * 100', depends_on: 'department_recommend_count,dialog_count', sort_order: 8, unit: '%' },
    { field_key: 'registration_click_count', field_label: '点击挂号量', data_type: 'number', is_required: true, sort_order: 9, unit: '人次' },
    { field_key: 'registration_rate', field_label: '分导诊挂号率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(registration_click_count / department_recommend_count) * 100', depends_on: 'registration_click_count,department_recommend_count', sort_order: 10, unit: '%' },
  ];

  for (const field of triageBaselineFields) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: '分导诊',
      field_type: 'baseline',
      is_system: true,
      ...field,
    });
  }

  for (const field of triageWeeklyFields) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: '分导诊',
      field_type: 'weekly',
      is_system: true,
      ...field,
    });
  }

  // ==================== 3. 智慧检验 ====================
  const smartTestBaselineFields = [
    { field_key: 'daily_test_count', field_label: '日均检验人次', data_type: 'number', is_required: true, sort_order: 1, unit: '人次' },
    { field_key: 'weekly_test_count', field_label: '周检验人次', data_type: 'number', is_auto_calculated: true, calculation_formula: 'daily_test_count * 7', depends_on: 'daily_test_count', sort_order: 2, unit: '人次' },
  ];

  const smartTestWeeklyFields = [
    { field_key: 'usage_count', field_label: '使用人次', data_type: 'number', is_required: true, sort_order: 1, unit: '人次' },
    { field_key: 'avg_usage_frequency', field_label: '患者人均使用频率', data_type: 'number', is_required: true, sort_order: 2, unit: '次' },
    { field_key: 'ai_interpretation_count', field_label: 'AI解读', data_type: 'number', is_required: true, sort_order: 3, unit: '次' },
    { field_key: 'ai_interpretation_rate', field_label: 'AI解读使用率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(ai_interpretation_count / usage_count) * 100', depends_on: 'ai_interpretation_count,usage_count', sort_order: 4, unit: '%' },
    { field_key: 'referral_trigger_count', field_label: '触发转诊人次', data_type: 'number', is_required: true, sort_order: 5, unit: '人次' },
    { field_key: 'referral_registration_count', field_label: '转诊挂号', data_type: 'number', is_required: true, sort_order: 6, unit: '人次' },
    { field_key: 'referral_rate', field_label: '转诊率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(referral_registration_count / referral_trigger_count) * 100', depends_on: 'referral_registration_count,referral_trigger_count', sort_order: 7, unit: '%' },
  ];

  for (const field of smartTestBaselineFields) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: '智慧检验',
      field_type: 'baseline',
      is_system: true,
      ...field,
    });
  }

  for (const field of smartTestWeeklyFields) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: '智慧检验',
      field_type: 'weekly',
      is_system: true,
      ...field,
    });
  }

  // ==================== 4. 门诊病历生成 ====================
  const outpatientRecordBaselineFields = [
    { field_key: 'daily_outpatient', field_label: '日均门诊量', data_type: 'number', is_required: true, sort_order: 1, unit: '人' },
    { field_key: 'weekly_outpatient', field_label: '周门诊量', data_type: 'number', is_auto_calculated: true, calculation_formula: 'daily_outpatient * 7', depends_on: 'daily_outpatient', sort_order: 2, unit: '人' },
  ];

  const outpatientRecordWeeklyFields = [
    { field_key: 'record_usage_count', field_label: '门诊病历使用量', data_type: 'number', is_required: true, sort_order: 1, unit: '次' },
    { field_key: 'record_usage_rate', field_label: '门诊病历使用率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(record_usage_count / baseline.weekly_outpatient) * 100', depends_on: 'record_usage_count,baseline.weekly_outpatient', sort_order: 2, unit: '%' },
  ];

  for (const field of outpatientRecordBaselineFields) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: '门诊病历生成',
      field_type: 'baseline',
      is_system: true,
      ...field,
    });
  }

  for (const field of outpatientRecordWeeklyFields) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: '门诊病历生成',
      field_type: 'weekly',
      is_system: true,
      ...field,
    });
  }

  // ==================== 5. 住院病历质控 ====================
  const inpatientQcBaselineFields = [
    { field_key: 'daily_admission', field_label: '日均入院人数', data_type: 'number', is_required: true, sort_order: 1, unit: '人' },
    { field_key: 'weekly_admission', field_label: '周入院人数', data_type: 'number', is_auto_calculated: true, calculation_formula: 'daily_admission * 7', depends_on: 'daily_admission', sort_order: 2, unit: '人' },
    { field_key: 'total_doctors', field_label: '医生总数', data_type: 'number', is_required: true, sort_order: 3, unit: '人' },
  ];

  const inpatientQcWeeklyFields = [
    { field_key: 'admission_record_usage', field_label: '入院记录使用量', data_type: 'number', is_required: true, sort_order: 1, unit: '次' },
    { field_key: 'admission_record_rate', field_label: '入院记录使用率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(admission_record_usage / baseline.weekly_admission) * 100', depends_on: 'admission_record_usage,baseline.weekly_admission', sort_order: 2, unit: '%' },
    { field_key: 'first_course_usage', field_label: '首次病程使用量', data_type: 'number', is_required: true, sort_order: 3, unit: '次' },
    { field_key: 'first_course_rate', field_label: '首次病程使用率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(first_course_usage / baseline.weekly_admission) * 100', depends_on: 'first_course_usage,baseline.weekly_admission', sort_order: 4, unit: '%' },
    { field_key: 'discharge_record_usage', field_label: '出院记录使用量', data_type: 'number', is_required: true, sort_order: 5, unit: '次' },
    { field_key: 'discharge_record_rate', field_label: '出院记录使用率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(discharge_record_usage / baseline.weekly_admission) * 100', depends_on: 'discharge_record_usage,baseline.weekly_admission', sort_order: 6, unit: '%' },
    { field_key: 'doctor_usage_count', field_label: '医生使用量', data_type: 'number', is_required: true, sort_order: 7, unit: '人' },
    { field_key: 'doctor_usage_rate', field_label: '医生使用率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(doctor_usage_count / baseline.total_doctors) * 100', depends_on: 'doctor_usage_count,baseline.total_doctors', sort_order: 8, unit: '%' },
  ];

  for (const field of inpatientQcBaselineFields) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: '住院病历质控',
      field_type: 'baseline',
      is_system: true,
      ...field,
    });
  }

  for (const field of inpatientQcWeeklyFields) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: '住院病历质控',
      field_type: 'weekly',
      is_system: true,
      ...field,
    });
  }

  // ==================== 6. 病情分析 ====================
  // 病情分析模块没有使用率计算，不需要基线数据
  const conditionAnalysisWeeklyFields = [
    { field_key: 'disease_analysis_count', field_label: '智能疾病分析使用次数', data_type: 'number', is_required: true, sort_order: 1, unit: '次' },
    { field_key: 'medication_record_count', field_label: '用药记录使用次数', data_type: 'number', is_required: true, sort_order: 2, unit: '次' },
    { field_key: 'surgery_record_count', field_label: '手术记录使用次数', data_type: 'number', is_required: true, sort_order: 3, unit: '次' },
    { field_key: 'test_suggestion_count', field_label: '检验检查建议使用次数', data_type: 'number', is_required: true, sort_order: 4, unit: '次' },
    { field_key: 'medication_suggestion_count', field_label: '用药建议使用次数', data_type: 'number', is_required: true, sort_order: 5, unit: '次' },
    { field_key: 'surgery_suggestion_count', field_label: '手术建议使用次数', data_type: 'number', is_required: true, sort_order: 6, unit: '次' },
  ];

  for (const field of conditionAnalysisWeeklyFields) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: '病情分析',
      field_type: 'weekly',
      is_system: true,
      ...field,
    });
  }

  // ==================== 7. 住院病历生成 ====================
  const inpatientRecordBaselineFields = [
    { field_key: 'daily_admission', field_label: '日均入院人数', data_type: 'number', is_required: true, sort_order: 1, unit: '人' },
    { field_key: 'weekly_admission', field_label: '周入院人数', data_type: 'number', is_auto_calculated: true, calculation_formula: 'daily_admission * 7', depends_on: 'daily_admission', sort_order: 2, unit: '人' },
    { field_key: 'daily_discharge', field_label: '日均出院人数', data_type: 'number', is_required: true, sort_order: 3, unit: '人' },
    { field_key: 'weekly_discharge', field_label: '周出院人数', data_type: 'number', is_auto_calculated: true, calculation_formula: 'daily_discharge * 7', depends_on: 'daily_discharge', sort_order: 4, unit: '人' },
  ];

  const inpatientRecordWeeklyFields = [
    { field_key: 'admission_record_usage', field_label: '入院记录使用量', data_type: 'number', is_required: true, sort_order: 1, unit: '次' },
    { field_key: 'admission_record_rate', field_label: '入院记录使用率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(admission_record_usage / baseline.weekly_admission) * 100', depends_on: 'admission_record_usage,baseline.weekly_admission', sort_order: 2, unit: '%' },
    { field_key: 'first_course_usage', field_label: '首程记录使用量', data_type: 'number', is_required: true, sort_order: 3, unit: '次' },
    { field_key: 'first_course_rate', field_label: '首程记录使用率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(first_course_usage / baseline.weekly_admission) * 100', depends_on: 'first_course_usage,baseline.weekly_admission', sort_order: 4, unit: '%' },
    { field_key: 'discharge_record_usage', field_label: '出院记录使用量', data_type: 'number', is_required: true, sort_order: 5, unit: '次' },
    { field_key: 'discharge_record_rate', field_label: '出院记录使用率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(discharge_record_usage / baseline.weekly_discharge) * 100', depends_on: 'discharge_record_usage,baseline.weekly_discharge', sort_order: 6, unit: '%' },
    { field_key: 'disease_certificate_usage', field_label: '疾病证明书使用量', data_type: 'number', is_required: true, sort_order: 7, unit: '次' },
    { field_key: 'disease_certificate_rate', field_label: '疾病证明书使用率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(disease_certificate_usage / baseline.weekly_discharge) * 100', depends_on: 'disease_certificate_usage,baseline.weekly_discharge', sort_order: 8, unit: '%' },
  ];

  for (const field of inpatientRecordBaselineFields) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: '住院病历生成',
      field_type: 'baseline',
      is_system: true,
      ...field,
    });
  }

  for (const field of inpatientRecordWeeklyFields) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: '住院病历生成',
      field_type: 'weekly',
      is_system: true,
      ...field,
    });
  }

  // ==================== 8. AI总检 ====================
  const aiInspectionBaselineFields = [
    { field_key: 'daily_inspection', field_label: '日均体检人数', data_type: 'number', is_required: true, sort_order: 1, unit: '人' },
    { field_key: 'weekly_inspection', field_label: '周体检人数', data_type: 'number', is_auto_calculated: true, calculation_formula: 'daily_inspection * 7', depends_on: 'daily_inspection', sort_order: 2, unit: '人' },
  ];

  const aiInspectionWeeklyFields = [
    { field_key: 'report_generation_count', field_label: '总检报告生成数量', data_type: 'number', is_required: true, sort_order: 1, unit: '份' },
    { field_key: 'term_generation_count', field_label: '词条生成数量', data_type: 'number', is_required: true, sort_order: 2, unit: '条' },
    { field_key: 'term_reference_count', field_label: '词条引用总数量', data_type: 'number', is_required: true, sort_order: 3, unit: '次' },
    { field_key: 'report_usage_rate', field_label: '总检报告使用率', data_type: 'percentage', is_auto_calculated: true, calculation_formula: '(report_generation_count / baseline.weekly_inspection) * 100', depends_on: 'report_generation_count,baseline.weekly_inspection', sort_order: 4, unit: '%' },
  ];

  for (const field of aiInspectionBaselineFields) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: 'AI总检',
      field_type: 'baseline',
      is_system: true,
      ...field,
    });
  }

  for (const field of aiInspectionWeeklyFields) {
    await knex('module_field_configs').insert({
      id: uuidv4(),
      module_name: 'AI总检',
      field_type: 'weekly',
      is_system: true,
      ...field,
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  // 删除新增的模块配置（保留预问诊和病历质控的原有配置）
  const modulesToDelete = ['分导诊', '智慧检验', '门诊病历生成', '住院病历质控', '病情分析', '住院病历生成', 'AI总检'];

  for (const moduleName of modulesToDelete) {
    await knex('module_field_configs').where('module_name', moduleName).delete();
  }

  // 删除预问诊补充的字段
  await knex('module_field_configs')
    .where('module_name', '预问诊')
    .whereIn('field_key', ['sent_to_doctor_count', 'sent_rate'])
    .delete();
}
