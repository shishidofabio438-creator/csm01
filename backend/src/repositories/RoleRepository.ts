// 角色数据访问层
import { BaseRepository, QueryFilters, PaginatedResult } from './BaseRepository';
import db from '../database/connection';

export interface DbRole {
  id: string;
  name: string;
  description?: string;
  created_at?: Date;
  updated_at?: Date;
}

export class RoleRepository extends BaseRepository<DbRole> {
  constructor() {
    super('roles');
  }

  /**
   * 根据名称查找角色
   */
  async findByName(name: string): Promise<DbRole | null> {
    return this.findOneBy({ name } as Partial<DbRole>);
  }

  /**
   * 获取角色的用户数量
   */
  async getUserCount(roleId: string): Promise<number> {
    const result = await db('user_roles')
      .where('role_id', roleId)
      .count('* as count')
      .first();
    return Number(result?.count) || 0;
  }

  /**
   * 检查角色是否有关联用户
   */
  async hasUsers(roleId: string): Promise<boolean> {
    const count = await this.getUserCount(roleId);
    return count > 0;
  }

  /**
   * 获取所有角色及其用户数量
   */
  async findAllWithUserCount(): Promise<Array<DbRole & { userCount: number }>> {
    const roles = await this.query().orderBy('created_at', 'desc');

    const roleIds = roles.map((r: DbRole) => r.id);
    const userCounts = await db('user_roles')
      .whereIn('role_id', roleIds)
      .select('role_id')
      .count('* as count')
      .groupBy('role_id');

    const countMap: Record<string, number> = {};
    userCounts.forEach((uc: any) => {
      countMap[uc.role_id] = Number(uc.count);
    });

    return roles.map((role: DbRole) => ({
      ...role,
      userCount: countMap[role.id] || 0,
    }));
  }

  /**
   * 安全删除角色（检查是否有关联用户）
   */
  async safeDelete(id: string): Promise<boolean> {
    const hasUsers = await this.hasUsers(id);
    if (hasUsers) {
      throw new Error('Cannot delete role with assigned users');
    }
    return this.delete(id);
  }
}

export const roleRepository = new RoleRepository();
