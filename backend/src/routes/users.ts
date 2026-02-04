import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, authorize } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';
import { authService } from '../services/authService';
import db from '../database/connection';
import { logger } from '../app';
import { v4 as uuidv4 } from 'uuid';
import bcryptjs from 'bcryptjs';

const router = Router();

// 验证 schema
const createUserSchema = z.object({
  name: z.string().min(1),
  username: z.string().min(1).max(100),
  email: z.string().optional(),
  password: z.string().min(6),
  region: z.string().optional(),
  roleIds: z.array(z.string()).optional(),
});

const updateUserSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  region: z.string().optional(),
});

const assignRolesSchema = z.object({
  roleIds: z.array(z.string()),
});

/**
 * GET /api/users
 * 获取用户列表 - 仅admin
 */
router.get('/', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const users = await db('users').select('*').orderBy('created_at', 'desc');

    // 为每个用户加载角色
    const usersWithRoles = await Promise.all(
      users.map(async (user) => {
        const roles = await db('user_roles')
          .join('roles', 'user_roles.role_id', 'roles.id')
          .where('user_roles.user_id', user.id)
          .select('roles.*');
        return { ...user, roles };
      })
    );

    res.json({ users: usersWithRoles });
  } catch (error: any) {
    logger.error('Get users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/users/:id
 * 获取单个用户 - 仅admin或用户本人
 */
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    // 检查权限：仅admin或用户本人可以查看
    if (req.user?.id !== req.params.id && !req.user?.roles.includes('admin')) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    const user = await db('users').where('id', req.params.id).first();
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const roles = await db('user_roles')
      .join('roles', 'user_roles.role_id', 'roles.id')
      .where('user_roles.user_id', user.id)
      .select('roles.*');

    res.json({ user: { ...user, roles } });
  } catch (error: any) {
    logger.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/users
 * 创建用户 - 仅admin
 */
router.post('/', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createUserSchema.parse(req.body);

    // 检查用户名是否已存在
    const existingUser = await db('users').where('username', data.username).first();
    if (existingUser) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    // 创建用户
    const user = await authService.createUser({
      name: data.name,
      username: data.username,
      email: data.email,
      password: data.password,
      region: data.region,
    });

    // 分配角色
    if (data.roleIds && data.roleIds.length > 0) {
      await authService.assignRolesToUser(user.id, data.roleIds);
    }

    // 重新加载用户以获取角色
    const userWithRoles = await authService.getUserById(user.id);

    res.status(201).json({ user: userWithRoles });
  } catch (error: any) {
    logger.error('Create user error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/users/:id
 * 编辑用户 - 仅admin或用户本人
 */
router.put('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    // 检查权限
    if (req.user?.id !== req.params.id && !req.user?.roles.includes('admin')) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    const data = updateUserSchema.parse(req.body);

    const user = await db('users').where('id', req.params.id).first();
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const updateData: any = {};
    if (data.name) updateData.name = data.name;
    if (data.email) updateData.email = data.email;
    if (data.region !== undefined) updateData.region = data.region;

    await db('users').where('id', req.params.id).update(updateData);
    logger.info(`User updated: ${req.params.id}`);

    const updatedUser = await authService.getUserById(req.params.id);
    res.json({ user: updatedUser });
  } catch (error: any) {
    logger.error('Update user error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/users/:id
 * 删除用户 - 仅admin
 */
router.delete('/:id', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = await db('users').where('id', req.params.id).first();
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // 防止删除最后一个admin
    if (user.id === req.user?.id) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }

    await authService.deleteUser(req.params.id);
    res.json({ message: 'User deleted successfully' });
  } catch (error: any) {
    logger.error('Delete user error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/users/:id/roles
 * 为用户分配角色 - 仅admin
 */
router.post('/:id/roles', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = assignRolesSchema.parse(req.body);

    const user = await db('users').where('id', req.params.id).first();
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // 验证所有角色ID是否存在
    const roles = await db('roles').whereIn('id', data.roleIds).select('id');
    if (roles.length !== data.roleIds.length) {
      return res.status(400).json({ error: 'Some role IDs are invalid' });
    }

    // 分配角色
    await authService.assignRolesToUser(req.params.id, data.roleIds);

    // 重新加载用户
    const updatedUser = await authService.getUserById(req.params.id);
    res.json({ user: updatedUser });
  } catch (error: any) {
    logger.error('Assign roles error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(500).json({ error: error.message });
  }
});

export default router;
