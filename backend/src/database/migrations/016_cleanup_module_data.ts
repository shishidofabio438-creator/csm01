import type { Knex } from 'knex';

/**
 * 清理数据：
 * 1. 删除旧的"病历质控"字段配置（保留"住院病历质控"）
 * 2. 删除没有字段配置的"智能随访"模块
 */
export async function up(knex: Knex): Promise<void> {
  // 1. 删除旧的"病历质控"字段配置
  const deletedConfigs = await knex('module_field_configs')
    .where('module_name', '病历质控')
    .delete();
  console.log(`Deleted ${deletedConfigs} old "病历质控" field configs`);

  // 2. 删除没有字段配置的"智能随访"模块
  // 先检查是否有关联数据
  const hasModuleData = await knex('module_data')
    .where('module_name', '智能随访')
    .count('* as count')
    .first();

  if (!hasModuleData || Number(hasModuleData.count) === 0) {
    const deletedModules = await knex('modules')
      .where('name', '智能随访')
      .delete();
    console.log(`Deleted ${deletedModules} "智能随访" modules (no field config)`);
  } else {
    console.log('Skipped deleting "智能随访" modules - has existing data');
  }
}

export async function down(knex: Knex): Promise<void> {
  // 无法恢复删除的数据，仅记录日志
  console.log('Cannot restore deleted data in down migration');
}
