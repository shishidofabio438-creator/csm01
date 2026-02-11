import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 1. 先删除外键约束
  await knex.raw(`
    ALTER TABLE weekly_reports
    DROP FOREIGN KEY weekly_reports_reviewer_id_foreign
  `);

  // 2. 删除审核相关字段
  await knex.schema.table('weekly_reports', (table) => {
    table.dropColumn('reviewer_id');
    table.dropColumn('reviewed_at');
    table.dropColumn('review_comment');
  });

  // 3. 修改 status 字段的枚举值
  // MySQL 不支持直接修改 ENUM，需要先改为 VARCHAR，再改回 ENUM
  await knex.raw(`
    ALTER TABLE weekly_reports
    MODIFY COLUMN status VARCHAR(20) NOT NULL DEFAULT 'draft'
  `);

  // 4. 将 approved 和 rejected 状态改为 submitted
  await knex('weekly_reports')
    .whereIn('status', ['approved', 'rejected'])
    .update({ status: 'submitted' });

  // 5. 将 status 改回 ENUM，只包含 draft 和 submitted
  await knex.raw(`
    ALTER TABLE weekly_reports
    MODIFY COLUMN status ENUM('draft', 'submitted') NOT NULL DEFAULT 'draft'
  `);
}

export async function down(knex: Knex): Promise<void> {
  // 1. 恢复 status 为原来的 ENUM
  await knex.raw(`
    ALTER TABLE weekly_reports
    MODIFY COLUMN status ENUM('draft', 'submitted', 'approved', 'rejected') NOT NULL DEFAULT 'draft'
  `);

  // 2. 恢复审核相关字段
  await knex.schema.table('weekly_reports', (table) => {
    table.uuid('reviewer_id').nullable().references('id').inTable('users').onDelete('SET NULL');
    table.timestamp('reviewed_at').nullable();
    table.text('review_comment').nullable();
  });
}
