import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 将所有已验收模块的工时记录标记为验收后工时
  await knex.raw(`
    UPDATE time_statistics
    SET is_post_acceptance = true
    WHERE module_id IN (
      SELECT id FROM modules WHERE acceptance_status = 'accepted'
    )
    AND is_post_acceptance = false
  `);

  console.log('已将所有已验收模块的工时记录更新为验收后工时');
}

export async function down(knex: Knex): Promise<void> {
  // 回滚操作：将所有工时记录恢复为验收前工时
  await knex.raw(`
    UPDATE time_statistics
    SET is_post_acceptance = false
    WHERE module_id IN (
      SELECT id FROM modules WHERE acceptance_status = 'accepted'
    )
  `);
}
