import type { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';

export async function up(knex: Knex): Promise<void> {
  // 删除旧的运营状态数据
  await knex('operation_statuses').del();

  // 插入新的模块运营状态（与模块状态一致）
  const moduleStatuses = [
    { value: '运营中', label: '运营中', color: 'bg-success/20 text-success border-success/50', color_key: 'success', is_system: true, sort_order: 1 },
    { value: '试运营', label: '试运营', color: 'bg-success/20 text-success border-success/50', color_key: 'success', is_system: true, sort_order: 2 },
    { value: '运营调试', label: '运营调试', color: 'bg-success/20 text-success border-success/50', color_key: 'success', is_system: true, sort_order: 3 },
    { value: '期初排查', label: '期初排查', color: 'bg-primary/20 text-primary border-primary/50', color_key: 'primary', is_system: true, sort_order: 4 },
    { value: '实施交付', label: '实施交付', color: 'bg-primary/20 text-primary border-primary/50', color_key: 'primary', is_system: true, sort_order: 5 },
    { value: '已立项', label: '已立项', color: 'bg-muted text-muted-foreground border-border', color_key: 'muted', is_system: true, sort_order: 6 },
    { value: '暂停', label: '暂停', color: 'bg-warning/20 text-warning border-warning/50', color_key: 'warning', is_system: true, sort_order: 7 },
    { value: '挂起', label: '挂起', color: 'bg-warning/20 text-warning border-warning/50', color_key: 'warning', is_system: true, sort_order: 8 },
    { value: '运营回复-回复商务', label: '运营回复-回复商务', color: 'bg-destructive/20 text-destructive border-destructive/50', color_key: 'destructive', is_system: true, sort_order: 9 },
    { value: '运营回复-回复实施', label: '运营回复-回复实施', color: 'bg-destructive/20 text-destructive border-destructive/50', color_key: 'destructive', is_system: true, sort_order: 10 },
  ];

  for (const status of moduleStatuses) {
    await knex('operation_statuses').insert({
      id: uuidv4(),
      ...status,
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  // 恢复旧的运营状态数据
  await knex('operation_statuses').del();

  const oldStatuses = [
    { value: '运营中', label: '运营中', color: 'bg-success/20 text-success border-success/50', color_key: 'success', is_system: true, sort_order: 1 },
    { value: '排期中', label: '排期中', color: 'bg-primary/20 text-primary border-primary/50', color_key: 'primary', is_system: true, sort_order: 2 },
    { value: '暂停中', label: '暂停中', color: 'bg-warning/20 text-warning border-warning/50', color_key: 'warning', is_system: true, sort_order: 3 },
    { value: '运营回复', label: '运营回复', color: 'bg-destructive/20 text-destructive border-destructive/50', color_key: 'destructive', is_system: true, sort_order: 4 },
    { value: '未运营', label: '未运营', color: 'bg-muted text-muted-foreground border-border', color_key: 'muted', is_system: true, sort_order: 5 },
  ];

  for (const status of oldStatuses) {
    await knex('operation_statuses').insert({
      id: uuidv4(),
      ...status,
    });
  }
}
