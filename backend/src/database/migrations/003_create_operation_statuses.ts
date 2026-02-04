import type { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';

export async function up(knex: Knex): Promise<void> {
  // 创建运营状态表
  await knex.schema.createTable('operation_statuses', (table) => {
    table.uuid('id').primary();
    table.string('value', 100).unique().notNullable();
    table.string('label', 100).notNullable();
    table.string('color', 255).notNullable();
    table.string('color_key', 50).notNullable();
    table.boolean('is_system').defaultTo(false);
    table.integer('sort_order').defaultTo(0);
    table.timestamps(true, true);
  });

  // 插入系统预置的运营状态
  const systemStatuses = [
    { value: '运营中', label: '运营中', color: 'bg-success/20 text-success border-success/50', color_key: 'success', is_system: true, sort_order: 1 },
    { value: '排期中', label: '排期中', color: 'bg-primary/20 text-primary border-primary/50', color_key: 'primary', is_system: true, sort_order: 2 },
    { value: '暂停中', label: '暂停中', color: 'bg-warning/20 text-warning border-warning/50', color_key: 'warning', is_system: true, sort_order: 3 },
    { value: '运营回复', label: '运营回复', color: 'bg-destructive/20 text-destructive border-destructive/50', color_key: 'destructive', is_system: true, sort_order: 4 },
    { value: '未运营', label: '未运营', color: 'bg-muted text-muted-foreground border-border', color_key: 'muted', is_system: true, sort_order: 5 },
  ];

  for (const status of systemStatuses) {
    await knex('operation_statuses').insert({
      id: uuidv4(),
      ...status,
    });
  }

  // 为hospitals表添加operation_status_id字段（如果需要关联）
  const hasColumn = await knex.schema.hasColumn('hospitals', 'operation_status');
  if (hasColumn) {
    // 如果已有operation_status字段，添加operation_status_id外键
    await knex.schema.table('hospitals', (table) => {
      table.uuid('operation_status_id').references('id').inTable('operation_statuses').onDelete('SET NULL');
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  // 删除hospitals表的operation_status_id字段
  const hasColumn = await knex.schema.hasColumn('hospitals', 'operation_status_id');
  if (hasColumn) {
    await knex.schema.table('hospitals', (table) => {
      table.dropColumn('operation_status_id');
    });
  }

  // 删除运营状态表
  await knex.schema.dropTable('operation_statuses');
}
