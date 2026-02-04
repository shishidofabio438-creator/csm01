import bcryptjs from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import db from '../database/connection';
import { User, UserWithPassword, AuthPayload, TokenPair, LoginRequest, RegisterRequest } from '../types';
import { generateAccessToken, generateRefreshToken } from '../middleware/auth';
import { logger } from '../app';
import { transformUserForApi, transformRoleForApi } from '../utils/transform';

export class AuthService {
  /**
   * 用户注册 - 已禁用，仅admin可通过API创建用户
   */
  async register(data: RegisterRequest): Promise<{ user: User; tokens: TokenPair }> {
    throw new Error('User registration is disabled. Please contact administrator.');
  }

  /**
   * 用户登录 - 仅从数据库验证
   */
  async login(data: LoginRequest): Promise<{ user: User; tokens: TokenPair }> {
    // 查找用户
    const user = await db('users').where('username', data.username).first();
    if (!user) {
      throw new Error('Invalid username or password');
    }

    // 验证密码
    const isPasswordValid = await bcryptjs.compare(data.password, user.password_hash);
    if (!isPasswordValid) {
      throw new Error('Invalid username or password');
    }

    // 获取用户的所有角色
    const roles = await db('user_roles')
      .join('roles', 'user_roles.role_id', 'roles.id')
      .where('user_roles.user_id', user.id)
      .select('roles.*');

    // 生成 token
    const payload: AuthPayload = {
      id: user.id,
      username: user.username,
      name: user.name,
      roles: roles.map(r => r.name),
      region: user.region,
    };

    const tokens: TokenPair = {
      accessToken: generateAccessToken(payload),
      refreshToken: generateRefreshToken(payload),
    };

    logger.info(`User logged in: ${user.username}`);

    return {
      user: await this.formatUser(user),
      tokens,
    };
  }

  /**
   * 刷新 token
   */
  async refreshToken(refreshToken: string): Promise<TokenPair> {
    // 这里应该验证 refresh token 并生成新的 access token
    // 实现留给后续
    throw new Error('Not implemented');
  }

  /**
   * 获取用户信息
   */
  async getUserById(id: string): Promise<User | null> {
    const user = await db('users').where('id', id).first();
    return user ? this.formatUser(user) : null;
  }

  /**
   * 创建用户 - 仅admin可调用
   */
  async createUser(data: {
    name: string;
    username: string;
    email?: string;
    password: string;
    region?: string;
  }): Promise<User> {
    // 检查用户名是否已存在
    const existingUser = await db('users').where('username', data.username).first();
    if (existingUser) {
      throw new Error('Username already exists');
    }

    // 密码加密
    const passwordHash = await bcryptjs.hash(data.password, 10);

    // 生成 UUID
    const userId = uuidv4();

    // 生成唯一的 email（如果未提供）
    const email = data.email || `${data.username}_${Date.now()}@example.com`;

    // 创建用户
    await db('users').insert({
      id: userId,
      name: data.name,
      username: data.username,
      email: email,
      password_hash: passwordHash,
      region: data.region || null,
    });

    // 查询刚创建的用户
    const user = await db('users').where('id', userId).first();

    logger.info(`User created: ${user.username}`);

    return this.formatUser(user);
  }

  /**
   * 更新用户
   */
  async updateUser(id: string, data: {
    name?: string;
    email?: string;
    region?: string;
  }): Promise<User> {
    await db('users').where('id', id).update(data);

    // 查询更新后的用户
    const user = await db('users').where('id', id).first();

    logger.info(`User updated: ${user.username}`);

    return this.formatUser(user);
  }

  /**
   * 删除用户
   */
  async deleteUser(id: string): Promise<void> {
    await db('users').where('id', id).delete();
    logger.info(`User deleted: ${id}`);
  }

  /**
   * 修改密码
   */
  async changePassword(userId: string, oldPassword: string, newPassword: string): Promise<void> {
    // 获取用户
    const user = await db('users').where('id', userId).first();
    if (!user) {
      throw new Error('User not found');
    }

    // 验证旧密码
    const isPasswordValid = await bcryptjs.compare(oldPassword, user.password_hash);
    if (!isPasswordValid) {
      throw new Error('Old password is incorrect');
    }

    // 加密新密码
    const newPasswordHash = await bcryptjs.hash(newPassword, 10);

    // 更新密码
    await db('users').where('id', userId).update({
      password_hash: newPasswordHash,
    });

    logger.info(`Password changed for user: ${user.username}`);
  }

  /**
   * 为用户分配角色
   */
  async assignRolesToUser(userId: string, roleIds: string[]): Promise<void> {
    // 删除现有角色
    await db('user_roles').where('user_id', userId).delete();

    // 添加新角色
    if (roleIds.length > 0) {
      const now = new Date();
      await db('user_roles').insert(
        roleIds.map(roleId => ({
          user_id: userId,
          role_id: roleId,
          created_at: now,
          updated_at: now,
        }))
      );
    }

    logger.info(`User roles updated: ${userId}`);
  }

  /**
   * 格式化用户对象（移除敏感信息，转换为camelCase）
   */
  private async formatUser(user: UserWithPassword): Promise<any> {
    const { password_hash, ...rest } = user;

    // 获取用户的所有角色
    const roles = await db('user_roles')
      .join('roles', 'user_roles.role_id', 'roles.id')
      .where('user_roles.user_id', user.id)
      .select('roles.*');

    // 转换为camelCase格式
    return {
      id: rest.id,
      name: rest.name,
      username: rest.username,
      email: rest.email,
      region: rest.region,
      avatarUrl: rest.avatar_url,
      roles: roles.map(r => transformRoleForApi(r)),
      createdAt: rest.created_at,
      updatedAt: rest.updated_at,
    };
  }
}

export const authService = new AuthService();
