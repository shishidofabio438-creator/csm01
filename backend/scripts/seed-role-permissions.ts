import db from '../src/database/connection.js';
import { v4 as uuidv4 } from 'uuid';

async function seedRolePermissions() {
  try {
    console.log('开始添加角色权限...');

    // 获取所有角色
    const roles = await db('roles').select('id', 'name');
    console.log('找到角色:', roles.map(r => r.name).join(', '));

    // 定义每个角色的菜单权限
    const rolePermissionsMap: Record<string, string[]> = {
      admin: [
        '/',
        '/operation-dashboard',
        '/projects',
        '/weekly-reports',
        '/time-statistics',
        '/faq',
        '/data-maintenance',
      ],
      manager: [
        '/',
        '/operation-dashboard',
        '/projects',
        '/weekly-reports',
        '/time-statistics',
        '/faq',
      ],
      csm: [
        '/',
        '/projects',
        '/time-statistics',
        '/faq',
      ],
      faq_reviewer: [
        '/faq',
      ],
    };

    // 清空现有权限
    await db('role_permissions').del();
    console.log('已清空现有权限');

    // 为每个角色添加权限
    for (const role of roles) {
      const menuUrls = rolePermissionsMap[role.name] || [];

      if (menuUrls.length > 0) {
        const permissions = menuUrls.map(url => ({
          id: uuidv4(),
          role_id: role.id,
          menu_url: url,
        }));

        await db('role_permissions').insert(permissions);
        console.log(`✓ 为角色 ${role.name} 添加了 ${menuUrls.length} 个菜单权限`);
      }
    }

    console.log('角色权限添加完成！');
    process.exit(0);
  } catch (error) {
    console.error('添加角色权限失败:', error);
    process.exit(1);
  }
}

seedRolePermissions();
