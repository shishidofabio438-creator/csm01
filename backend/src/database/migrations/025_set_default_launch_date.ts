import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 1. 添加 launch_date 字段
  await knex.schema.table('hospitals', (table) => {
    table.date('launch_date').nullable();
  });

  // 2. 为所有医院设置默认值为 created_at 的日期
  await knex.raw(`
    UPDATE hospitals
    SET launch_date = DATE(created_at)
    WHERE launch_date IS NULL
  `);
}

export async function down(knex: Knex): Promise<void> {
  // 删除 launch_date 字段
  await knex.schema.table('hospitals', (table) => {
    table.dropColumn('launch_date');
  });
}
