import type { Knex } from 'knex';

/**
 * 为 operation_statuses 表添加 category 字段
 *
 * category 用于对状态进行分类：
 * - operating: 运营中类（运营中、试运营、运营调试）
 * - scheduled: 排期中类（期初排查、实施交付、已立项）
 * - paused: 暂停类（暂停、挂起）
 * - rejected: 异常类（运营回复-回复商务、运营回复-回复实施）
 */
export async function up(knex: Knex): Promise<void> {
  // 检查 category 列是否已存在
  const hasCategory = await knex.schema.hasColumn('operation_statuses', 'category');
  if (!hasCategory) {
    await knex.schema.table('operation_statuses', (table) => {
      table.string('category', 50).defaultTo('operating');
    });
  }

  // 更新现有状态的 category
  const categoryMapping: Record<string, string> = {
    '运营中': 'operating',
    '试运营': 'operating',
    '运营调试': 'operating',
    '期初排查': 'scheduled',
    '实施交付': 'scheduled',
    '已立项': 'scheduled',
    '暂停': 'paused',
    '挂起': 'paused',
    '运营回复-回复商务': 'rejected',
    '运营回复-回复实施': 'rejected',
    // 旧状态映射（兼容）
    '排期中': 'scheduled',
    '暂停中': 'paused',
    '运营回复': 'rejected',
    '未运营': 'scheduled',
  };

  for (const [value, category] of Object.entries(categoryMapping)) {
    await knex('operation_statuses')
      .where('value', value)
      .update({ category });
  }
}

export async function down(knex: Knex): Promise<void> {
  const hasCategory = await knex.schema.hasColumn('operation_statuses', 'category');
  if (hasCategory) {
    await knex.schema.table('operation_statuses', (table) => {
      table.dropColumn('category');
    });
  }
}
