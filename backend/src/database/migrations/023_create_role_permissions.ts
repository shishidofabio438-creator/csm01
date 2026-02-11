import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 创建角色权限表
  await knex.schema.createTable('role_permissions', (table) => {
    table.uuid('id').primary();
    table.uuid('role_id').notNullable().references('id').inTable('roles').onDelete('CASCADE');
    table.string('menu_url', 255).notNullable();
    table.timestamps(true, true);

    // 添加唯一约束，防止重复权限
    table.unique(['role_id', 'menu_url']);

    // 添加索引以提高查询性能
    table.index('role_id');
    table.index('menu_url');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('role_permissions');
}
