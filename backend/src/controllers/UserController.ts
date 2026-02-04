// 用户控制器
import { Response } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { BaseController } from './BaseController';
import { userRepository } from '../repositories';
import { AuthenticatedRequest } from '../types';

// 验证 schema
const createUserSchema = z.object({
  name: z.string().min(1),
  username: z.string().min(3),
  email: z.string().email().optional(),
  password: z.string().min(6),
  region: z.string().optional(),
  roleIds: z.array(z.string().uuid()).optional(),
});

const updateUserSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  region: z.string().optional(),
});

export class UserController extends BaseController {
  /**
   * 获取用户列表
   */
  async getUsers(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const { region, search, limit, offset } = req.query;

      const result = await userRepository.findAllWithRoles({
        region: region as string,
        search: search as string,
        limit: limit ? Number(limit) : undefined,
        offset: offset ? Number(offset) : undefined,
      });

      return res.json({ users: result.data, total: result.total });
    } catch (error: any) {
      return this.handleError(res, error, 'Get users error');
    }
  }

  /**
   * 获取用户详情
   */
  async getUserById(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const user = await userRepository.findByIdWithRoles(req.params.id);

      if (!user) {
        return this.notFound(res, 'User not found');
      }

      return res.json({ user });
    } catch (error: any) {
      return this.handleError(res, error, 'Get user error');
    }
  }

  /**
   * 创建用户
   */
  async createUser(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const data = createUserSchema.parse(req.body);

      // 检查用户名是否已存在
      const existingUser = await userRepository.findByUsername(data.username);
      if (existingUser) {
        return this.error(res, 'Username already exists', 409);
      }

      // 检查邮箱是否已存在
      if (data.email) {
        const existingEmail = await userRepository.findByEmail(data.email);
        if (existingEmail) {
          return this.error(res, 'Email already exists', 409);
        }
      }

      // 加密密码
      const password_hash = await bcrypt.hash(data.password, 10);

      // 创建用户
      const newUser = await userRepository.create({
        name: data.name,
        username: data.username,
        email: data.email,
        password_hash,
        region: data.region,
      } as any);

      // 分配角色
      if (data.roleIds && data.roleIds.length > 0) {
        await userRepository.assignRoles(newUser.id, data.roleIds);
      }

      // 获取完整用户信息
      const user = await userRepository.findByIdWithRoles(newUser.id);

      return res.status(201).json({ user });
    } catch (error: any) {
      return this.handleError(res, error, 'Create user error');
    }
  }

  /**
   * 更新用户
   */
  async updateUser(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const data = updateUserSchema.parse(req.body);

      // 检查用户是否存在
      const existingUser = await userRepository.findById(req.params.id);
      if (!existingUser) {
        return this.notFound(res, 'User not found');
      }

      // 检查邮箱是否已被其他用户使用
      if (data.email) {
        const existingEmail = await userRepository.findByEmail(data.email);
        if (existingEmail && existingEmail.id !== req.params.id) {
          return this.error(res, 'Email already exists', 409);
        }
      }

      // 更新用户
      await userRepository.update(req.params.id, data as any);

      // 获取更新后的用户信息
      const user = await userRepository.findByIdWithRoles(req.params.id);

      return res.json({ user });
    } catch (error: any) {
      return this.handleError(res, error, 'Update user error');
    }
  }

  /**
   * 删除用户
   */
  async deleteUser(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const user = await userRepository.findById(req.params.id);
      if (!user) {
        return this.notFound(res, 'User not found');
      }

      await userRepository.delete(req.params.id);

      return this.noContent(res);
    } catch (error: any) {
      return this.handleError(res, error, 'Delete user error');
    }
  }

  /**
   * 分配角色给用户
   */
  async assignRoles(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const { roleIds } = req.body;

      if (!Array.isArray(roleIds)) {
        return this.error(res, 'roleIds must be an array');
      }

      const user = await userRepository.findById(req.params.id);
      if (!user) {
        return this.notFound(res, 'User not found');
      }

      await userRepository.assignRoles(req.params.id, roleIds);

      const updatedUser = await userRepository.findByIdWithRoles(req.params.id);

      return res.json({ user: updatedUser });
    } catch (error: any) {
      return this.handleError(res, error, 'Assign roles error');
    }
  }
}

export const userController = new UserController();
