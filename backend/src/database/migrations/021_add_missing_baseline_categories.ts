import type { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';

/**
 * 添加缺失的基线字段分类
 *
 * 原始迁移只创建了4个分类（门诊、住院、体检、检验）
 * 现在添加4个新分类（护理、药房、影像、手术）的示例字段
 */
export async function up(knex: Knex): Promise<void> {
  // 检查是否已存在这些分类的字段
  const existingCategories = await knex('hospital_baseline_configs')
    .distinct('category')
    .pluck('category');

  const newBaselineConfigs = [];

  // 护理类
  if (!existingCategories.includes('nursing')) {
    newBaselineConfigs.push(
      { category: 'nursing', category_label: '护理类', field_key: 'nurse_count', field_label: '护士数量', data_type: 'number', unit: '人', description: '医院护士总数', is_required: false, is_system: false, sort_order: 1 },
      { category: 'nursing', category_label: '护理类', field_key: 'avg_nursing_records', field_label: '平均护理记录量', data_type: 'number', unit: '份/周', description: '每周平均护理记录数量', is_required: false, is_system: false, sort_order: 2 },
      { category: 'nursing', category_label: '护理类', field_key: 'avg_vital_signs', field_label: '平均生命体征记录量', data_type: 'number', unit: '次/周', description: '每周平均生命体征记录次数', is_required: false, is_system: false, sort_order: 3 },
      { category: 'nursing', category_label: '护理类', field_key: 'avg_medication_records', field_label: '平均用药记录量', data_type: 'number', unit: '次/周', description: '每周平均用药记录次数', is_required: false, is_system: false, sort_order: 4 }
    );
  }

  // 药房类
  if (!existingCategories.includes('pharmacy')) {
    newBaselineConfigs.push(
      { category: 'pharmacy', category_label: '药房类', field_key: 'avg_prescriptions', field_label: '平均处方量', data_type: 'number', unit: '张/周', description: '每周平均处方数量', is_required: false, is_system: false, sort_order: 1 },
      { category: 'pharmacy', category_label: '药房类', field_key: 'avg_dispensing', field_label: '平均发药量', data_type: 'number', unit: '次/周', description: '每周平均发药次数', is_required: false, is_system: false, sort_order: 2 },
      { category: 'pharmacy', category_label: '药房类', field_key: 'avg_drug_review', field_label: '平均审方量', data_type: 'number', unit: '张/周', description: '每周平均审方数量', is_required: false, is_system: false, sort_order: 3 },
      { category: 'pharmacy', category_label: '药房类', field_key: 'pharmacist_count', field_label: '药师数量', data_type: 'number', unit: '人', description: '医院药师总数', is_required: false, is_system: false, sort_order: 4 },
      { category: 'pharmacy', category_label: '药房类', field_key: 'avg_inventory_check', field_label: '平均库存盘点量', data_type: 'number', unit: '次/周', description: '每周平均库存盘点次数', is_required: false, is_system: false, sort_order: 5 }
    );
  }

  // 影像类
  if (!existingCategories.includes('imaging')) {
    newBaselineConfigs.push(
      { category: 'imaging', category_label: '影像类', field_key: 'avg_ct_scans', field_label: '平均CT检查量', data_type: 'number', unit: '次/周', description: '每周平均CT检查次数', is_required: false, is_system: false, sort_order: 1 },
      { category: 'imaging', category_label: '影像类', field_key: 'avg_mri_scans', field_label: '平均MRI检查量', data_type: 'number', unit: '次/周', description: '每周平均MRI检查次数', is_required: false, is_system: false, sort_order: 2 },
      { category: 'imaging', category_label: '影像类', field_key: 'avg_xray', field_label: '平均X光检查量', data_type: 'number', unit: '次/周', description: '每周平均X光检查次数', is_required: false, is_system: false, sort_order: 3 },
      { category: 'imaging', category_label: '影像类', field_key: 'avg_ultrasound', field_label: '平均超声检查量', data_type: 'number', unit: '次/周', description: '每周平均超声检查次数', is_required: false, is_system: false, sort_order: 4 },
      { category: 'imaging', category_label: '影像类', field_key: 'radiologist_count', field_label: '影像医生数量', data_type: 'number', unit: '人', description: '医院影像医生总数', is_required: false, is_system: false, sort_order: 5 },
      { category: 'imaging', category_label: '影像类', field_key: 'avg_report_count', field_label: '平均报告量', data_type: 'number', unit: '份/周', description: '每周平均影像报告数量', is_required: false, is_system: false, sort_order: 6 }
    );
  }

  // 手术类
  if (!existingCategories.includes('surgery')) {
    newBaselineConfigs.push(
      { category: 'surgery', category_label: '手术类', field_key: 'avg_surgeries', field_label: '平均手术量', data_type: 'number', unit: '台/周', description: '每周平均手术台数', is_required: false, is_system: false, sort_order: 1 },
      { category: 'surgery', category_label: '手术类', field_key: 'operating_rooms', field_label: '手术室数量', data_type: 'number', unit: '间', description: '医院手术室总数', is_required: false, is_system: false, sort_order: 2 },
      { category: 'surgery', category_label: '手术类', field_key: 'surgeon_count', field_label: '外科医生数量', data_type: 'number', unit: '人', description: '医院外科医生总数', is_required: false, is_system: false, sort_order: 3 },
      { category: 'surgery', category_label: '手术类', field_key: 'avg_anesthesia', field_label: '平均麻醉量', data_type: 'number', unit: '次/周', description: '每周平均麻醉次数', is_required: false, is_system: false, sort_order: 4 },
      { category: 'surgery', category_label: '手术类', field_key: 'avg_surgery_records', field_label: '平均手术记录量', data_type: 'number', unit: '份/周', description: '每周平均手术记录数量', is_required: false, is_system: false, sort_order: 5 }
    );
  }

  // 插入新配置
  if (newBaselineConfigs.length > 0) {
    for (const config of newBaselineConfigs) {
      await knex('hospital_baseline_configs').insert({
        id: uuidv4(),
        ...config,
      });
    }
    console.log(`Added ${newBaselineConfigs.length} new baseline field configs`);
  } else {
    console.log('All categories already exist, no new configs added');
  }
}

export async function down(knex: Knex): Promise<void> {
  // 删除新添加的分类
  await knex('hospital_baseline_configs')
    .whereIn('category', ['nursing', 'pharmacy', 'imaging', 'surgery'])
    .delete();

  console.log('Removed nursing, pharmacy, imaging, and surgery baseline configs');
}
