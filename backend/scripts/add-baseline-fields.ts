import db from '../src/database/connection';
import { v4 as uuidv4 } from 'uuid';

/**
 * 添加更多医院基线字段配置
 *
 * 新增字段分类：
 * 1. 门诊类 - 补充更多门诊相关指标
 * 2. 住院类 - 补充更多住院相关指标
 * 3. 检验类 - 补充检验相关指标
 * 4. 体检类 - 补充体检相关指标
 * 5. 药房类 - 新增药房相关指标
 * 6. 影像类 - 新增影像相关指标
 * 7. 手术类 - 新增手术相关指标
 * 8. 护理类 - 新增护理相关指标
 */

interface FieldConfig {
  category: string;
  categoryLabel: string;
  fieldKey: string;
  fieldLabel: string;
  dataType: 'number' | 'text' | 'percentage';
  unit?: string;
  placeholder?: string;
  description?: string;
  isRequired: boolean;
  isSystem: boolean;
}

const newFields: FieldConfig[] = [
  // ==================== 门诊类（补充） ====================
  {
    category: 'outpatient',
    categoryLabel: '门诊类',
    fieldKey: 'avg_daily_registration',
    fieldLabel: '日均挂号量',
    dataType: 'number',
    unit: '人次/天',
    placeholder: '请输入日均挂号量',
    description: '医院每天平均挂号人次',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'outpatient',
    categoryLabel: '门诊类',
    fieldKey: 'avg_daily_outpatient',
    fieldLabel: '日均门诊量',
    dataType: 'number',
    unit: '人次/天',
    placeholder: '请输入日均门诊量',
    description: '医院每天平均门诊接诊人次',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'outpatient',
    categoryLabel: '门诊类',
    fieldKey: 'outpatient_departments',
    fieldLabel: '门诊科室数',
    dataType: 'number',
    unit: '个',
    placeholder: '请输入门诊科室数量',
    description: '医院开设的门诊科室总数',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'outpatient',
    categoryLabel: '门诊类',
    fieldKey: 'avg_waiting_time',
    fieldLabel: '平均候诊时间',
    dataType: 'number',
    unit: '分钟',
    placeholder: '请输入平均候诊时间',
    description: '患者平均等待就诊的时间',
    isRequired: false,
    isSystem: false,
  },

  // ==================== 住院类（补充） ====================
  {
    category: 'inpatient',
    categoryLabel: '住院类',
    fieldKey: 'total_beds',
    fieldLabel: '总床位数',
    dataType: 'number',
    unit: '张',
    placeholder: '请输入总床位数',
    description: '医院住院部总床位数量',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'inpatient',
    categoryLabel: '住院类',
    fieldKey: 'avg_bed_occupancy_rate',
    fieldLabel: '平均床位使用率',
    dataType: 'percentage',
    unit: '%',
    placeholder: '请输入平均床位使用率',
    description: '床位的平均使用率',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'inpatient',
    categoryLabel: '住院类',
    fieldKey: 'avg_length_of_stay',
    fieldLabel: '平均住院天数',
    dataType: 'number',
    unit: '天',
    placeholder: '请输入平均住院天数',
    description: '患者平均住院时长',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'inpatient',
    categoryLabel: '住院类',
    fieldKey: 'nurse_count',
    fieldLabel: '护士数量',
    dataType: 'number',
    unit: '人',
    placeholder: '请输入护士数量',
    description: '住院部护士总人数',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'inpatient',
    categoryLabel: '住院类',
    fieldKey: 'avg_daily_rounds',
    fieldLabel: '日均查房次数',
    dataType: 'number',
    unit: '次/天',
    placeholder: '请输入日均查房次数',
    description: '医生每天平均查房次数',
    isRequired: false,
    isSystem: false,
  },

  // ==================== 检验类（补充） ====================
  {
    category: 'laboratory',
    categoryLabel: '检验类',
    fieldKey: 'avg_daily_lab_tests',
    fieldLabel: '日均检验量',
    dataType: 'number',
    unit: '次/天',
    placeholder: '请输入日均检验量',
    description: '检验科每天平均检验次数',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'laboratory',
    categoryLabel: '检验类',
    fieldKey: 'lab_equipment_count',
    fieldLabel: '检验设备数量',
    dataType: 'number',
    unit: '台',
    placeholder: '请输入检验设备数量',
    description: '检验科设备总数',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'laboratory',
    categoryLabel: '检验类',
    fieldKey: 'avg_report_time',
    fieldLabel: '平均出报告时间',
    dataType: 'number',
    unit: '小时',
    placeholder: '请输入平均出报告时间',
    description: '从采样到出具报告的平均时间',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'laboratory',
    categoryLabel: '检验类',
    fieldKey: 'lab_technician_count',
    fieldLabel: '检验技师数量',
    dataType: 'number',
    unit: '人',
    placeholder: '请输入检验技师数量',
    description: '检验科技师总人数',
    isRequired: false,
    isSystem: false,
  },

  // ==================== 体检类（补充） ====================
  {
    category: 'physical_exam',
    categoryLabel: '体检类',
    fieldKey: 'avg_daily_physical_exam',
    fieldLabel: '日均体检量',
    dataType: 'number',
    unit: '人次/天',
    placeholder: '请输入日均体检量',
    description: '体检中心每天平均体检人次',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'physical_exam',
    categoryLabel: '体检类',
    fieldKey: 'physical_exam_packages',
    fieldLabel: '体检套餐数量',
    dataType: 'number',
    unit: '个',
    placeholder: '请输入体检套餐数量',
    description: '提供的体检套餐种类数',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'physical_exam',
    categoryLabel: '体检类',
    fieldKey: 'avg_exam_duration',
    fieldLabel: '平均体检时长',
    dataType: 'number',
    unit: '分钟',
    placeholder: '请输入平均体检时长',
    description: '单人完成体检的平均时间',
    isRequired: false,
    isSystem: false,
  },

  // ==================== 药房类（新增） ====================
  {
    category: 'pharmacy',
    categoryLabel: '药房类',
    fieldKey: 'avg_daily_prescriptions',
    fieldLabel: '日均处方量',
    dataType: 'number',
    unit: '张/天',
    placeholder: '请输入日均处方量',
    description: '药房每天平均处理的处方数量',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'pharmacy',
    categoryLabel: '药房类',
    fieldKey: 'avg_weekly_prescriptions',
    fieldLabel: '周均处方量',
    dataType: 'number',
    unit: '张/周',
    placeholder: '请输入周均处方量',
    description: '药房每周平均处理的处方数量',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'pharmacy',
    categoryLabel: '药房类',
    fieldKey: 'pharmacist_count',
    fieldLabel: '药师数量',
    dataType: 'number',
    unit: '人',
    placeholder: '请输入药师数量',
    description: '药房药师总人数',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'pharmacy',
    categoryLabel: '药房类',
    fieldKey: 'drug_varieties',
    fieldLabel: '药品品种数',
    dataType: 'number',
    unit: '种',
    placeholder: '请输入药品品种数',
    description: '药房储备的药品种类总数',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'pharmacy',
    categoryLabel: '药房类',
    fieldKey: 'avg_dispensing_time',
    fieldLabel: '平均配药时间',
    dataType: 'number',
    unit: '分钟',
    placeholder: '请输入平均配药时间',
    description: '从接收处方到配药完成的平均时间',
    isRequired: false,
    isSystem: false,
  },

  // ==================== 影像类（新增） ====================
  {
    category: 'imaging',
    categoryLabel: '影像类',
    fieldKey: 'avg_daily_imaging',
    fieldLabel: '日均影像检查量',
    dataType: 'number',
    unit: '次/天',
    placeholder: '请输入日均影像检查量',
    description: '影像科每天平均检查次数',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'imaging',
    categoryLabel: '影像类',
    fieldKey: 'avg_weekly_imaging',
    fieldLabel: '周均影像检查量',
    dataType: 'number',
    unit: '次/周',
    placeholder: '请输入周均影像检查量',
    description: '影像科每周平均检查次数',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'imaging',
    categoryLabel: '影像类',
    fieldKey: 'ct_count',
    fieldLabel: 'CT设备数量',
    dataType: 'number',
    unit: '台',
    placeholder: '请输入CT设备数量',
    description: 'CT扫描设备总数',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'imaging',
    categoryLabel: '影像类',
    fieldKey: 'mri_count',
    fieldLabel: 'MRI设备数量',
    dataType: 'number',
    unit: '台',
    placeholder: '请输入MRI设备数量',
    description: '核磁共振设备总数',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'imaging',
    categoryLabel: '影像类',
    fieldKey: 'xray_count',
    fieldLabel: 'X光设备数量',
    dataType: 'number',
    unit: '台',
    placeholder: '请输入X光设备数量',
    description: 'X光机设备总数',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'imaging',
    categoryLabel: '影像类',
    fieldKey: 'radiologist_count',
    fieldLabel: '影像医师数量',
    dataType: 'number',
    unit: '人',
    placeholder: '请输入影像医师数量',
    description: '影像科医师总人数',
    isRequired: false,
    isSystem: false,
  },

  // ==================== 手术类（新增） ====================
  {
    category: 'surgery',
    categoryLabel: '手术类',
    fieldKey: 'avg_daily_surgeries',
    fieldLabel: '日均手术量',
    dataType: 'number',
    unit: '台/天',
    placeholder: '请输入日均手术量',
    description: '手术室每天平均手术台数',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'surgery',
    categoryLabel: '手术类',
    fieldKey: 'avg_weekly_surgeries',
    fieldLabel: '周均手术量',
    dataType: 'number',
    unit: '台/周',
    placeholder: '请输入周均手术量',
    description: '手术室每周平均手术台数',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'surgery',
    categoryLabel: '手术类',
    fieldKey: 'operating_rooms',
    fieldLabel: '手术室数量',
    dataType: 'number',
    unit: '间',
    placeholder: '请输入手术室数量',
    description: '医院手术室总数',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'surgery',
    categoryLabel: '手术类',
    fieldKey: 'surgeon_count',
    fieldLabel: '外科医生数量',
    dataType: 'number',
    unit: '人',
    placeholder: '请输入外科医生数量',
    description: '外科医生总人数',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'surgery',
    categoryLabel: '手术类',
    fieldKey: 'avg_surgery_duration',
    fieldLabel: '平均手术时长',
    dataType: 'number',
    unit: '小时',
    placeholder: '请输入平均手术时长',
    description: '单台手术的平均时长',
    isRequired: false,
    isSystem: false,
  },

  // ==================== 护理类（新增） ====================
  {
    category: 'nursing',
    categoryLabel: '护理类',
    fieldKey: 'total_nurses',
    fieldLabel: '护士总数',
    dataType: 'number',
    unit: '人',
    placeholder: '请输入护士总数',
    description: '医院护士总人数',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'nursing',
    categoryLabel: '护理类',
    fieldKey: 'nurse_patient_ratio',
    fieldLabel: '护患比',
    dataType: 'text',
    placeholder: '如：1:3',
    description: '护士与患者的比例',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'nursing',
    categoryLabel: '护理类',
    fieldKey: 'avg_daily_nursing_records',
    fieldLabel: '日均护理记录数',
    dataType: 'number',
    unit: '份/天',
    placeholder: '请输入日均护理记录数',
    description: '每天平均完成的护理记录数量',
    isRequired: false,
    isSystem: false,
  },
  {
    category: 'nursing',
    categoryLabel: '护理类',
    fieldKey: 'nursing_quality_score',
    fieldLabel: '护理质量评分',
    dataType: 'number',
    unit: '分',
    placeholder: '请输入护理质量评分（0-100）',
    description: '护理质量考核平均分数',
    isRequired: false,
    isSystem: false,
  },
];

async function addNewFields() {
  try {
    console.log('开始添加新的基线字段配置...\n');
    console.log(`计划添加 ${newFields.length} 个新字段\n`);

    let addedCount = 0;
    let skippedCount = 0;

    for (const field of newFields) {
      // 检查字段是否已存在
      const existing = await db('hospital_baseline_configs')
        .where('field_key', field.fieldKey)
        .first();

      if (existing) {
        console.log(`⏭️  跳过: ${field.fieldLabel} (${field.fieldKey}) - 已存在`);
        skippedCount++;
        continue;
      }

      // 获取该分类的最大排序号
      const maxOrder = await db('hospital_baseline_configs')
        .where('category', field.category)
        .max('sort_order as max')
        .first();

      const sortOrder = (maxOrder?.max || 0) + 1;

      // 插入新字段
      await db('hospital_baseline_configs').insert({
        id: uuidv4(),
        category: field.category,
        category_label: field.categoryLabel,
        field_key: field.fieldKey,
        field_label: field.fieldLabel,
        data_type: field.dataType,
        unit: field.unit,
        placeholder: field.placeholder,
        description: field.description,
        is_required: field.isRequired,
        is_system: field.isSystem,
        sort_order: sortOrder,
      });

      console.log(`✓ 添加: ${field.fieldLabel} (${field.fieldKey})`);
      addedCount++;
    }

    console.log('\n=== 添加完成 ===');
    console.log(`✓ 成功添加: ${addedCount} 个字段`);
    console.log(`⏭️  跳过: ${skippedCount} 个字段（已存在）`);

    // 统计各分类的字段数量
    console.log('\n=== 字段统计 ===');
    const stats = await db('hospital_baseline_configs')
      .select('category', 'category_label')
      .count('* as count')
      .groupBy('category', 'category_label')
      .orderBy('category');

    for (const stat of stats) {
      console.log(`${stat.category_label} (${stat.category}): ${stat.count} 个字段`);
    }

    const total = await db('hospital_baseline_configs').count('* as count').first();
    console.log(`\n总计: ${total?.count} 个字段`);

    console.log('\n🎉 字段配置更新完成！');
    console.log('\n📝 下一步:');
    console.log('1. 访问前端: http://localhost:8080/data-maintenance');
    console.log('2. 点击"字段配置" → "医院基线数据"');
    console.log('3. 查看新添加的字段');

  } catch (error) {
    console.error('❌ 错误:', error);
    process.exit(1);
  } finally {
    await db.destroy();
  }
}

addNewFields();
