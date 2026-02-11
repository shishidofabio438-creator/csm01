import db from '../database/connection';
import { v4 as uuidv4 } from 'uuid';

export class RoleSecondaryPermissionRepository {
  /**
   * 获取角色的所有二级权限
   * @returns Record<pageKey, secondaryKeys[]>
   */
  async getPermissionsByRoleId(roleId: string): Promise<Record<string, string[]>> {
    const permissions = await db('role_secondary_permissions')
      .where('role_id', roleId)
      .select('page_key', 'secondary_key');

    // 转换为 { pageKey: [secondaryKey1, secondaryKey2, ...] } 格式
    const result: Record<string, string[]> = {};
    for (const perm of permissions) {
      if (!result[perm.page_key]) {
        result[perm.page_key] = [];
      }
      result[perm.page_key].push(perm.secondary_key);
    }

    return result;
  }

  /**
   * 获取所有角色的二级权限
   * @returns Record<roleName, Record<pageKey, secondaryKeys[]>>
   */
  async getAllRoleSecondaryPermissions(): Promise<Record<string, Record<string, string[]>>> {
    const roles = await db('roles').select('id', 'name');
    const result: Record<string, Record<string, string[]>> = {};

    for (const role of roles) {
      result[role.name] = await this.getPermissionsByRoleId(role.id);
    }

    return result;
  }

  /**
   * 设置角色在某个页面的二级权限（覆盖式）
   */
  async setPagePermissions(roleId: string, pageKey: string, secondaryKeys: string[]): Promise<void> {
    await db.transaction(async (trx) => {
      // 删除该角色在该页面的所有现有权限
      await trx('role_secondary_permissions')
        .where({ role_id: roleId, page_key: pageKey })
        .delete();

      // 插入新的权限
      if (secondaryKeys.length > 0) {
        const records = secondaryKeys.map(secondaryKey => ({
          id: uuidv4(),
          role_id: roleId,
          page_key: pageKey,
          secondary_key: secondaryKey,
        }));

        await trx('role_secondary_permissions').insert(records);
      }
    });
  }

  /**
   * 切换角色的单个二级权限
   * @returns 是否添加了权限（true=添加，false=删除）
   */
  async togglePermission(roleId: string, pageKey: string, secondaryKey: string): Promise<boolean> {
    const existing = await db('role_secondary_permissions')
      .where({ role_id: roleId, page_key: pageKey, secondary_key: secondaryKey })
      .first();

    if (existing) {
      // 删除权限
      await db('role_secondary_permissions').where('id', existing.id).delete();
      return false;
    } else {
      // 添加权限
      await db('role_secondary_permissions').insert({
        id: uuidv4(),
        role_id: roleId,
        page_key: pageKey,
        secondary_key: secondaryKey,
      });
      return true;
    }
  }

  /**
   * 删除角色的所有二级权限
   */
  async deleteByRoleId(roleId: string): Promise<void> {
    await db('role_secondary_permissions').where('role_id', roleId).delete();
  }

  /**
   * 检查角色是否有某个二级权限
   */
  async hasPermission(roleId: string, pageKey: string, secondaryKey: string): Promise<boolean> {
    const count = await db('role_secondary_permissions')
      .where({ role_id: roleId, page_key: pageKey, secondary_key: secondaryKey })
      .count('* as count')
      .first();

    return Number(count?.count) > 0;
  }
}

export const roleSecondaryPermissionRepository = new RoleSecondaryPermissionRepository();
