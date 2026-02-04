// 用户数据访问层
import { BaseRepository, QueryFilters, PaginatedResult } from './BaseRepository';
import db from '../database/connection';

export interface DbUser {
  id: string;
  name: string;
  username: string;
  email?: string;
  password_hash: string;
  region?: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface UserWithRoles extends Omit<DbUser, 'password_hash'> {
  roles: Array<{ id: string; name: string; description?: string }>;
}

export interface UserFilters extends QueryFilters {
  region?: string;
  search?: string;
}

export class UserRepository extends BaseRepository<DbUser> {
  constructor() {
    super('users');
  }

  /**
   * 根据用户名查找用户
   */
  async findByUsername(username: string): Promise<DbUser | null> {
    return this.findOneBy({ username } as Partial<DbUser>);
  }

  /**
   * 根据邮箱查找用户
   */
  async findByEmail(email: string): Promise<DbUser | null> {
    return this.findOneBy({ email } as Partial<DbUser>);
  }

  /**
   * 获取用户及其角色
   */
  async findByIdWithRoles(id: string): Promise<UserWithRoles | null> {
    const user = await this.findById(id);
    if (!user) return null;

    const roles = await db('roles')
      .join('user_roles', 'roles.id', 'user_roles.role_id')
      .where('user_roles.user_id', id)
      .select('roles.id', 'roles.name', 'roles.description');

    const { password_hash, ...userWithoutPassword } = user;
    return { ...userWithoutPassword, roles };
  }

  /**
   * 获取所有用户及其角色
   */
  async findAllWithRoles(filters?: UserFilters): Promise<PaginatedResult<UserWithRoles>> {
    let query = this.query();

    if (filters?.region) {
      query = query.where('region', filters.region);
    }
    if (filters?.search) {
      query = query.where(function() {
        this.where('name', 'like', `%${filters.search}%`)
          .orWhere('username', 'like', `%${filters.search}%`)
          .orWhere('email', 'like', `%${filters.search}%`);
      });
    }

    const countResult = await query.clone().count('* as count').first();
    const total = Number(countResult?.count) || 0;

    const limit = filters?.limit || 50;
    const offset = filters?.offset || 0;

    const users = await query
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

    // 获取所有用户的角色
    const userIds = users.map((u: DbUser) => u.id);
    const userRoles = await db('user_roles')
      .join('roles', 'roles.id', 'user_roles.role_id')
      .whereIn('user_roles.user_id', userIds)
      .select('user_roles.user_id', 'roles.id', 'roles.name', 'roles.description');

    // 组装用户角色
    const data: UserWithRoles[] = users.map((user: DbUser) => {
      const { password_hash, ...userWithoutPassword } = user;
      const roles = userRoles
        .filter((ur: any) => ur.user_id === user.id)
        .map((ur: any) => ({ id: ur.id, name: ur.name, description: ur.description }));
      return { ...userWithoutPassword, roles };
    });

    return { data, total, limit, offset };
  }

  /**
   * 分配角色给用户
   */
  async assignRoles(userId: string, roleIds: string[]): Promise<void> {
    // 先删除现有角色
    await db('user_roles').where('user_id', userId).delete();

    // 添加新角色
    if (roleIds.length > 0) {
      const userRoles = roleIds.map(roleId => ({
        user_id: userId,
        role_id: roleId,
      }));
      await db('user_roles').insert(userRoles);
    }
  }

  /**
   * 获取用户的角色ID列表
   */
  async getUserRoleIds(userId: string): Promise<string[]> {
    const roles = await db('user_roles')
      .where('user_id', userId)
      .select('role_id');
    return roles.map((r: any) => r.role_id);
  }
}

export const userRepository = new UserRepository();
