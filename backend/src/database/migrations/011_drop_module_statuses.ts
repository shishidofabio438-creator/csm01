import type { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';

/**
 * 删除冗余的 module_statuses 表
 *
 * 原因：operation_statuses 表已经包含了模块运营状态数据（通过 009_update_operation_statuses 迁移更新）
 * module_statuses 表与 operation_statuses 表数据重复，为避免混淆，删除 module_statuses 表
 */
export async function up(knex: Knex): Promise<void> {
  // 检查表是否存在
  const exists = await knex.schema.hasTable('module_statuses');
  if (exists) {
    await knex.schema.dropTable('module_statuses');
  }
}

export async function down(knex: Knex): Promise<void> {
  // 恢复 module_statuses 表
  const exists = await knex.schema.hasTable('module_statuses');
  if (!exists) {
    await knex.schema.createTable('module_statuses', (table) => {
      table.uuid('id').primary();
      table.string('value', 100).unique().notNullable();
      table.string('label', 100).notNullable();
      table.string('color', 255).notNullable();
      table.string('color_key', 50).notNullable();
      table.string('category', 50).notNullable().defaultTo('operating');
      table.boolean('is_system').defaultTo(false);
      table.integer('sort_order').defaultTo(0);
      table.timestamps(true, true);
    });

    // 插入系统预置的模块状态
    const systemStatuses = [
      { value: '运营中', label: '运营中', color: 'bg-success/10 text-success border-success/30', color_key: 'success', category: 'operating', is_system: true, sort_order: 1 },
      { value: '试运营', label: '试运营', color: 'bg-success/10 text-success border-success/30', color_key: 'success', category: 'operating', is_system: true, sort_order: 2 },
      { value: '运营调试', label: '运营调试', color: 'bg-success/10 text-success border-success/30', color_key: 'success', category: 'operating', is_system: true, sort_order: 3 },
      { value: '期初排查', label: '期初排查', color: 'bg-primary/10 text-primary border-primary/30', color_key: 'primary', category: 'scheduled', is_system: true, sort_order: 4 },
      { value: '实施交付', label: '实施交付', color: 'bg-primary/10 text-primary border-primary/30', color_key: 'primary', category: 'scheduled', is_system: true, sort_order: 5 },
      { value: '已立项', label: '已立项', color: 'bg-muted text-muted-foreground border-border', color_key: 'muted', category: 'scheduled', is_system: true, sort_order: 6 },
      { value: '暂停', label: '暂停', color: 'bg-warning/10 text-warning border-warning/30', color_key: 'warning', category: 'paused', is_system: true, sort_order: 7 },
      { value: '挂起', label: '挂起', color: 'bg-warning/10 text-warning border-warning/30', color_key: 'warning', category: 'paused', is_system: true, sort_order: 8 },
      { value: '运营回复-回复商务', label: '运营回复-回复商务', color: 'bg-destructive/10 text-destructive border-destructive/30', color_key: 'destructive', category: 'rejected', is_system: true, sort_order: 9 },
      { value: '运营回复-回复实施', label: '运营回复-回复实施', color: 'bg-destructive/10 text-destructive border-destructive/30', color_key: 'destructive', category: 'rejected', is_system: true, sort_order: 10 },
    ];

    for (const status of systemStatuses) {
      await knex('module_statuses').insert({
        id: uuidv4(),
        ...status,
      });
    }
  }
}
