import type { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';

export async function up(knex: Knex): Promise<void> {
  // 创建模块状态表
  await knex.schema.createTable('module_statuses', (table) => {
    table.uuid('id').primary();
    table.string('value', 100).unique().notNullable();
    table.string('label', 100).notNullable();
    table.string('color', 255).notNullable();
    table.string('color_key', 50).notNullable();
    // 状态分类：operating(运营中), scheduled(排期中), paused(暂停), rejected(异常)
    table.string('category', 50).notNullable().defaultTo('operating');
    table.boolean('is_system').defaultTo(false);
    table.integer('sort_order').defaultTo(0);
    table.timestamps(true, true);
  });

  // 插入系统预置的模块状态（与数据库枚举对应）
  const systemStatuses = [
    // 运营中类
    { value: '运营中', label: '运营中', color: 'bg-success/10 text-success border-success/30', color_key: 'success', category: 'operating', is_system: true, sort_order: 1 },
    { value: '试运营', label: '试运营', color: 'bg-success/10 text-success border-success/30', color_key: 'success', category: 'operating', is_system: true, sort_order: 2 },
    { value: '运营调试', label: '运营调试', color: 'bg-success/10 text-success border-success/30', color_key: 'success', category: 'operating', is_system: true, sort_order: 3 },
    // 排期中类
    { value: '期初排查', label: '期初排查', color: 'bg-primary/10 text-primary border-primary/30', color_key: 'primary', category: 'scheduled', is_system: true, sort_order: 4 },
    { value: '实施交付', label: '实施交付', color: 'bg-primary/10 text-primary border-primary/30', color_key: 'primary', category: 'scheduled', is_system: true, sort_order: 5 },
    { value: '已立项', label: '已立项', color: 'bg-muted text-muted-foreground border-border', color_key: 'muted', category: 'scheduled', is_system: true, sort_order: 6 },
    // 暂停类
    { value: '暂停', label: '暂停', color: 'bg-warning/10 text-warning border-warning/30', color_key: 'warning', category: 'paused', is_system: true, sort_order: 7 },
    { value: '挂起', label: '挂起', color: 'bg-warning/10 text-warning border-warning/30', color_key: 'warning', category: 'paused', is_system: true, sort_order: 8 },
    // 异常类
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

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('module_statuses');
}
