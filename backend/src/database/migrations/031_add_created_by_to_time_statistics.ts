import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 为 time_statistics 表添加 created_by 字段
  await knex.schema.table('time_statistics', (table) => {
    table.uuid('created_by').nullable().references('id').inTable('users').onDelete('SET NULL');
  });

  console.log('已为 time_statistics 表添加 created_by 字段');
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.table('time_statistics', (table) => {
    table.dropColumn('created_by');
  });
}
