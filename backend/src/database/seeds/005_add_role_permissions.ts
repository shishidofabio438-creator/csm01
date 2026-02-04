import type { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';

/**
 * 角色权限种子文件
 * 确保所有角色都有正确的菜单权限配置
 */
export async function seed(knex: Knex): Promise<void> {
  // 获取所有角色
  const roles = await knex('roles').select('id', 'name');
  if (roles.length === 0) {
    console.log('No roles found, skipping role permissions seed...');
    return;
  }

  // 定义每个角色的权限
  const rolePermissionsConfig: Record<string, string[]> = {
    admin: [
      '/',
      '/operation-dashboard',
      '/projects',
      '/product-modules',
      '/data-entry',
      '/time-statistics',
      '/faq',
      '/data-maintenance',
    ],
    manager: [
      '/',
      '/operation-dashboard',
      '/projects',
      '/product-modules',
      '/data-entry',
      '/time-statistics',
      '/faq',
    ],
    csm: [
      '/',
      '/projects',
      '/product-modules',
      '/data-entry',
      '/time-statistics',
      '/faq',
    ],
    faq_reviewer: [
      '/',
      '/faq',
    ],
  };

  // 为每个角色检查并添加缺失的权限
  for (const role of roles) {
    const permissions = rolePermissionsConfig[role.name];
    if (!permissions) {
      console.log(`No permissions defined for role: ${role.name}`);
      continue;
    }

    for (const menuUrl of permissions) {
      // 检查权限是否已存在
      const existing = await knex('role_permissions')
        .where('role_id', role.id)
        .where('menu_url', menuUrl)
        .first();

      if (!existing) {
        await knex('role_permissions').insert({
          id: uuidv4(),
          role_id: role.id,
          menu_url: menuUrl,
          created_at: new Date(),
        });
        console.log(`Added permission: ${role.name} -> ${menuUrl}`);
      }
    }
  }

  console.log('Role permissions seed completed');
}
