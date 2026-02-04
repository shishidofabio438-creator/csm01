import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 创建角色表
  await knex.schema.createTable('roles', (table) => {
    table.uuid('id').primary();
    table.string('name', 100).unique().notNullable();
    table.text('description');
    table.timestamps(true, true);
  });

  // 创建用户-角色关联表
  await knex.schema.createTable('user_roles', (table) => {
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.uuid('role_id').notNullable().references('id').inTable('roles').onDelete('CASCADE');
    table.primary(['user_id', 'role_id']);
    table.timestamps(true, true);
  });

  // 添加username字段到users表
  await knex.schema.table('users', (table) => {
    table.string('username', 100).unique().notNullable().after('id');
  });

  // 迁移现有用户的role数据到user_roles表
  // 首先创建默认角色
  const defaultRoles = [
    { id: knex.raw('UUID()'), name: 'admin', description: '管理员' },
    { id: knex.raw('UUID()'), name: 'manager', description: '区域负责人' },
    { id: knex.raw('UUID()'), name: 'csm', description: '客户成功经理' },
    { id: knex.raw('UUID()'), name: 'faq_reviewer', description: 'FAQ审核员' },
  ];

  // 插入默认角色
  for (const role of defaultRoles) {
    await knex('roles').insert({
      id: knex.raw('UUID()'),
      name: role.name,
      description: role.description,
    });
  }

  // 迁移用户角色数据
  const users = await knex('users').select('*');
  for (const user of users) {
    if (user.role) {
      const role = await knex('roles').where('name', user.role).first();
      if (role) {
        await knex('user_roles').insert({
          user_id: user.id,
          role_id: role.id,
        });
      }
    }
  }

  // 删除users表中的role字段
  await knex.schema.table('users', (table) => {
    table.dropColumn('role');
  });

  // 为users表添加索引
  await knex.schema.table('users', (table) => {
    table.index('username');
  });

  // 为user_roles表添加索引
  await knex.schema.table('user_roles', (table) => {
    table.index('user_id');
    table.index('role_id');
  });
}

export async function down(knex: Knex): Promise<void> {
  // 恢复users表的role字段
  await knex.schema.table('users', (table) => {
    table.enum('role', ['admin', 'manager', 'csm', 'faq_reviewer']).notNullable().defaultTo('csm');
  });

  // 从user_roles表恢复role数据
  const userRoles = await knex('user_roles')
    .join('roles', 'user_roles.role_id', 'roles.id')
    .select('user_roles.user_id', 'roles.name');

  for (const ur of userRoles) {
    await knex('users').where('id', ur.user_id).update({ role: ur.name });
  }

  // 删除username字段
  await knex.schema.table('users', (table) => {
    table.dropColumn('username');
  });

  // 删除user_roles表
  await knex.schema.dropTable('user_roles');

  // 删除roles表
  await knex.schema.dropTable('roles');
}
