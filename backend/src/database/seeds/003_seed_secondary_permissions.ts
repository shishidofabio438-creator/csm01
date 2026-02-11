import type { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';

/**
 * 默认二级权限配置
 */
const DEFAULT_SECONDARY_PERMISSIONS: Record<string, Record<string, string[]>> = {
  admin: {
    'data-maintenance': ['hospitals', 'modules', 'fields', 'status', 'users', 'roles', 'regions'],
    'operation-dashboard': ['overview', 'hospitals', 'modules', 'trends'],
    'project-detail': ['modules', 'timeentry', 'logs', 'weekly', 'bugs'],
  },
  manager: {
    'data-maintenance': ['hospitals'],
    'operation-dashboard': ['overview', 'hospitals', 'modules', 'trends'],
    'project-detail': ['modules', 'timeentry', 'logs', 'weekly', 'bugs'],
  },
  csm: {
    'data-maintenance': [],
    'operation-dashboard': ['overview', 'hospitals'],
    'project-detail': ['modules', 'logs', 'weekly', 'bugs'],
  },
  faq_reviewer: {
    'data-maintenance': [],
    'operation-dashboard': [],
    'project-detail': [],
  },
};

export async function seed(knex: Knex): Promise<void> {
  // 获取所有角色
  const roles = await knex('roles').select('id', 'name');

  for (const role of roles) {
    const permissions = DEFAULT_SECONDARY_PERMISSIONS[role.name];
    if (!permissions) continue;

    // 检查该角色是否已有二级权限配置
    const existingCount = await knex('role_secondary_permissions')
      .where('role_id', role.id)
      .count('* as count')
      .first();

    if (existingCount && Number(existingCount.count) > 0) {
      console.log(`Role ${role.name} already has secondary permissions, skipping...`);
      continue;
    }

    // 插入二级权限
    const records = [];
    for (const [pageKey, secondaryKeys] of Object.entries(permissions)) {
      for (const secondaryKey of secondaryKeys) {
        records.push({
          id: uuidv4(),
          role_id: role.id,
          page_key: pageKey,
          secondary_key: secondaryKey,
        });
      }
    }

    if (records.length > 0) {
      await knex('role_secondary_permissions').insert(records);
      console.log(`Seeded ${records.length} secondary permissions for role: ${role.name}`);
    }
  }
}
