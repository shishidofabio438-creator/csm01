// 角色权限数据访问层
import { BaseRepository } from './BaseRepository';
import db from '../database/connection';
import { v4 as uuidv4 } from 'uuid';

export interface RolePermission {
  id: string;
  role_id: string;
  menu_url: string;
  created_at?: Date;
}

export class RolePermissionRepository extends BaseRepository<RolePermission> {
  constructor() {
    super('role_permissions');
  }

  /**
   * 获取角色的所有菜单权限
   */
  async getPermissionsByRoleId(roleId: string): Promise<string[]> {
    const permissions = await this.query()
      .where('role_id', roleId)
      .select('menu_url');
    return permissions.map((p: any) => p.menu_url);
  }

  /**
   * 获取角色的所有菜单权限（通过角色名称）
   */
  async getPermissionsByRoleName(roleName: string): Promise<string[]> {
    const permissions = await db('role_permissions')
      .join('roles', 'roles.id', 'role_permissions.role_id')
      .where('roles.name', roleName)
      .select('role_permissions.menu_url');
    return permissions.map((p: any) => p.menu_url);
  }

  /**
   * 获取所有角色的权限配置
   */
  async getAllRolePermissions(): Promise<Record<string, string[]>> {
    const results = await db('role_permissions')
      .join('roles', 'roles.id', 'role_permissions.role_id')
      .select('roles.name as role_name', 'role_permissions.menu_url');

    const permissions: Record<string, string[]> = {};
    results.forEach((row: any) => {
      if (!permissions[row.role_name]) {
        permissions[row.role_name] = [];
      }
      permissions[row.role_name].push(row.menu_url);
    });

    return permissions;
  }

  /**
   * 设置角色的菜单权限（替换现有权限）
   */
  async setRolePermissions(roleId: string, menuUrls: string[]): Promise<void> {
    // 删除现有权限
    await this.query().where('role_id', roleId).delete();

    // 插入新权限
    if (menuUrls.length > 0) {
      const records = menuUrls.map(url => ({
        id: uuidv4(),
        role_id: roleId,
        menu_url: url,
      }));
      await this.query().insert(records);
    }
  }

  /**
   * 添加单个菜单权限
   */
  async addPermission(roleId: string, menuUrl: string): Promise<void> {
    const existing = await this.query()
      .where('role_id', roleId)
      .where('menu_url', menuUrl)
      .first();

    if (!existing) {
      await this.query().insert({
        id: uuidv4(),
        role_id: roleId,
        menu_url: menuUrl,
      });
    }
  }

  /**
   * 移除单个菜单权限
   */
  async removePermission(roleId: string, menuUrl: string): Promise<void> {
    await this.query()
      .where('role_id', roleId)
      .where('menu_url', menuUrl)
      .delete();
  }

  /**
   * 切换菜单权限（有则删除，无则添加）
   * 使用事务确保并发安全
   */
  async togglePermission(roleId: string, menuUrl: string): Promise<boolean> {
    return await this.db.transaction(async (trx) => {
      const existing = await trx('role_permissions')
        .where('role_id', roleId)
        .where('menu_url', menuUrl)
        .first();

      if (existing) {
        await trx('role_permissions')
          .where('role_id', roleId)
          .where('menu_url', menuUrl)
          .delete();
        return false; // 返回false表示权限已移除
      } else {
        // 使用 INSERT IGNORE 避免并发插入冲突
        await trx.raw(
          'INSERT IGNORE INTO role_permissions (id, role_id, menu_url) VALUES (?, ?, ?)',
          [uuidv4(), roleId, menuUrl]
        );
        return true; // 返回true表示权限已添加
      }
    });
  }

  /**
   * 删除角色的所有权限
   */
  async deleteByRoleId(roleId: string): Promise<void> {
    await this.query().where('role_id', roleId).delete();
  }
}

export const rolePermissionRepository = new RolePermissionRepository();
