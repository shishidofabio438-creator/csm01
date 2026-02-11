import type { Knex } from 'knex';
import bcryptjs from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

export async function seed(knex: Knex): Promise<void> {
  // 检查是否已有用户数据，如果有则跳过
  const existingUsers = await knex('users').count('* as count').first();
  if (existingUsers && Number(existingUsers.count) > 0) {
    console.log('Users already exist, skipping seed to preserve existing data...');
    return;
  }

  // 删除现有数据（仅在没有用户时执行）
  await knex('user_roles').del();
  await knex('users').del();
  await knex('roles').del();

  // 创建角色
  const adminRoleId = uuidv4();
  const managerRoleId = uuidv4();
  const csmRoleId = uuidv4();
  const faqReviewerRoleId = uuidv4();

  await knex('roles').insert([
    {
      id: adminRoleId,
      name: 'admin',
      description: '管理员',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: managerRoleId,
      name: 'manager',
      description: '区域负责人',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: csmRoleId,
      name: 'csm',
      description: '客户成功经理',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: faqReviewerRoleId,
      name: 'faq_reviewer',
      description: 'FAQ审核员',
      created_at: new Date(),
      updated_at: new Date(),
    },
  ]);

  // 创建测试用户
  const hashedPassword = await bcryptjs.hash('123456', 10);
  const adminHashedPassword = await bcryptjs.hash('admin123', 10);

  const adminUserId = uuidv4();
  const managerUserId = uuidv4();
  const csmUserId = uuidv4();

  await knex('users').insert([
    {
      id: adminUserId,
      name: 'Admin User',
      username: 'admin',
      email: 'admin@example.com',
      password_hash: adminHashedPassword,
      region: 'Beijing',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: managerUserId,
      name: 'Manager User',
      username: 'manager',
      email: 'manager@example.com',
      password_hash: hashedPassword,
      region: 'Shanghai',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: csmUserId,
      name: 'CSM User',
      username: 'csm',
      email: 'csm@example.com',
      password_hash: hashedPassword,
      region: 'Guangzhou',
      created_at: new Date(),
      updated_at: new Date(),
    },
  ]);

  // 分配角色
  await knex('user_roles').insert([
    {
      user_id: adminUserId,
      role_id: adminRoleId,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      user_id: managerUserId,
      role_id: managerRoleId,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      user_id: csmUserId,
      role_id: csmRoleId,
      created_at: new Date(),
      updated_at: new Date(),
    },
    // 为admin用户分配多个角色（演示多角色功能）
    {
      user_id: adminUserId,
      role_id: faqReviewerRoleId,
      created_at: new Date(),
      updated_at: new Date(),
    },
  ]);
}
