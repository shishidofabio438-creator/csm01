import type { Knex } from 'knex';

/**
 * 更新模块名称，使其与 module_field_configs 表中的配置保持一致
 */
export async function up(knex: Knex): Promise<void> {
  // 更新模块名称映射
  const nameMapping: Record<string, string> = {
    '慧检': '智慧检验',
    '病历质控': '住院病历质控',
    '智能随访': '智能随访', // 保持不变，但这个模块没有配置字段
  };

  for (const [oldName, newName] of Object.entries(nameMapping)) {
    if (oldName !== newName) {
      await knex('modules')
        .where('name', oldName)
        .update({ name: newName, updated_at: new Date() });
    }
  }

  console.log('Module names updated to match field configs');
}

export async function down(knex: Knex): Promise<void> {
  // 回滚模块名称
  const nameMapping: Record<string, string> = {
    '智慧检验': '慧检',
    '住院病历质控': '病历质控',
  };

  for (const [oldName, newName] of Object.entries(nameMapping)) {
    await knex('modules')
      .where('name', oldName)
      .update({ name: newName, updated_at: new Date() });
  }
}
