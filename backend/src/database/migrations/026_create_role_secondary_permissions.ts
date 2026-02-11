import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 创建角色二级权限表
  await knex.schema.createTable('role_secondary_permissions', (table) => {
    table.uuid('id').primary();
    table.uuid('role_id').notNullable().references('id').inTable('roles').onDelete('CASCADE');
    table.string('page_key', 100).notNullable().comment('一级页面标识，如 data-maintenance');
    table.string('secondary_key', 100).notNullable().comment('二级页面标识，如 hospitals');
    table.timestamps(true, true);

    // 添加唯一约束，防止重复权限
    table.unique(['role_id', 'page_key', 'secondary_key']);

    // 添加索引以提高查询性能
    table.index('role_id');
    table.index(['role_id', 'page_key']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('role_secondary_permissions');
}
