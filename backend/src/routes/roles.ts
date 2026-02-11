import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, authorize } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';
import db from '../database/connection';
import { logger } from '../app';
import { v4 as uuidv4 } from 'uuid';
import { rolePermissionRepository, roleSecondaryPermissionRepository } from '../repositories';

const router = Router();

// 验证 schema
const createRoleSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
});

const updateRoleSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
});

const setPermissionsSchema = z.object({
  permissions: z.array(z.string()),
});

/**
 * GET /api/roles
 * 获取所有角色
 */
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const roles = await db('roles').select('*').orderBy('created_at', 'desc');
    res.json({ roles });
  } catch (error: any) {
    logger.error('Get roles error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/roles/permissions
 * 获取所有角色的菜单权限配置
 */
router.get('/permissions', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const permissions = await rolePermissionRepository.getAllRolePermissions();
    res.json({ permissions });
  } catch (error: any) {
    logger.error('Get role permissions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/roles/secondary-permissions
 * 获取所有角色的二级权限配置
 */
router.get('/secondary-permissions', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const permissions = await roleSecondaryPermissionRepository.getAllRoleSecondaryPermissions();
    res.json({ permissions });
  } catch (error: any) {
    logger.error('Get role secondary permissions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/roles/:id
 * 获取单个角色
 */
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const role = await db('roles').where('id', req.params.id).first();
    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }

    // 获取角色的菜单权限
    const permissions = await rolePermissionRepository.getPermissionsByRoleId(req.params.id);

    res.json({ role: { ...role, permissions } });
  } catch (error: any) {
    logger.error('Get role error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/roles/:id/permissions
 * 获取角色的菜单权限
 */
router.get('/:id/permissions', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const role = await db('roles').where('id', req.params.id).first();
    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }

    const permissions = await rolePermissionRepository.getPermissionsByRoleId(req.params.id);
    res.json({ permissions });
  } catch (error: any) {
    logger.error('Get role permissions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/roles/:id/permissions
 * 设置角色的菜单权限 - 仅admin
 */
router.put('/:id/permissions', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = setPermissionsSchema.parse(req.body);

    const role = await db('roles').where('id', req.params.id).first();
    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }

    await rolePermissionRepository.setRolePermissions(req.params.id, data.permissions);
    logger.info(`Role permissions updated: ${role.name} -> ${data.permissions.join(', ')}`);

    res.json({ message: 'Permissions updated successfully', permissions: data.permissions });
  } catch (error: any) {
    logger.error('Update role permissions error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/roles/:id/permissions/toggle
 * 切换角色的单个菜单权限 - 仅admin
 */
router.post('/:id/permissions/toggle', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { menuUrl } = req.body;
    if (!menuUrl) {
      return res.status(400).json({ error: 'menuUrl is required' });
    }

    const role = await db('roles').where('id', req.params.id).first();
    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }

    const hasPermission = await rolePermissionRepository.togglePermission(req.params.id, menuUrl);
    logger.info(`Role permission toggled: ${role.name} ${menuUrl} -> ${hasPermission ? 'added' : 'removed'}`);

    // 返回更新后的权限列表
    const permissions = await rolePermissionRepository.getPermissionsByRoleId(req.params.id);

    res.json({
      message: hasPermission ? 'Permission added' : 'Permission removed',
      hasPermission,
      permissions
    });
  } catch (error: any) {
    logger.error('Toggle role permission error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/roles/:id/secondary-permissions
 * 获取角色的二级权限
 */
router.get('/:id/secondary-permissions', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const role = await db('roles').where('id', req.params.id).first();
    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }

    const permissions = await roleSecondaryPermissionRepository.getPermissionsByRoleId(req.params.id);
    res.json({ permissions });
  } catch (error: any) {
    logger.error('Get role secondary permissions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/roles/:id/secondary-permissions/:pageKey
 * 设置角色在某个页面的二级权限 - 仅admin
 */
router.put('/:id/secondary-permissions/:pageKey', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { permissions } = req.body;
    if (!Array.isArray(permissions)) {
      return res.status(400).json({ error: 'permissions must be an array' });
    }

    const role = await db('roles').where('id', req.params.id).first();
    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }

    await roleSecondaryPermissionRepository.setPagePermissions(req.params.id, req.params.pageKey, permissions);
    logger.info(`Role secondary permissions updated: ${role.name} ${req.params.pageKey} -> ${permissions.join(', ')}`);

    res.json({ message: 'Secondary permissions updated successfully', permissions });
  } catch (error: any) {
    logger.error('Update role secondary permissions error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/roles/:id/secondary-permissions/toggle
 * 切换角色的单个二级权限 - 仅admin
 */
router.post('/:id/secondary-permissions/toggle', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { pageKey, secondaryKey } = req.body;
    if (!pageKey || !secondaryKey) {
      return res.status(400).json({ error: 'pageKey and secondaryKey are required' });
    }

    const role = await db('roles').where('id', req.params.id).first();
    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }

    const hasPermission = await roleSecondaryPermissionRepository.togglePermission(req.params.id, pageKey, secondaryKey);
    logger.info(`Role secondary permission toggled: ${role.name} ${pageKey}/${secondaryKey} -> ${hasPermission ? 'added' : 'removed'}`);

    // 返回更新后的该页面的权限列表
    const permissions = await roleSecondaryPermissionRepository.getPermissionsByRoleId(req.params.id);

    res.json({
      message: hasPermission ? 'Permission added' : 'Permission removed',
      hasPermission,
      permissions: permissions[pageKey] || []
    });
  } catch (error: any) {
    logger.error('Toggle role secondary permission error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/roles
 * 创建角色 - 仅admin
 */
router.post('/', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createRoleSchema.parse(req.body);

    // 检查角色名是否已存在
    const existingRole = await db('roles').where('name', data.name).first();
    if (existingRole) {
      return res.status(400).json({ error: 'Role name already exists' });
    }

    const role = {
      id: uuidv4(),
      name: data.name,
      description: data.description,
    };

    await db('roles').insert(role);
    logger.info(`Role created: ${role.name}`);

    res.status(201).json({ role });
  } catch (error: any) {
    logger.error('Create role error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/roles/:id
 * 编辑角色 - 仅admin
 */
router.put('/:id', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = updateRoleSchema.parse(req.body);

    const role = await db('roles').where('id', req.params.id).first();
    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }

    // 检查新的角色名是否已存在
    if (data.name && data.name !== role.name) {
      const existingRole = await db('roles').where('name', data.name).first();
      if (existingRole) {
        return res.status(400).json({ error: 'Role name already exists' });
      }
    }

    const updateData: any = {};
    if (data.name) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description;

    await db('roles').where('id', req.params.id).update(updateData);
    logger.info(`Role updated: ${req.params.id}`);

    const updatedRole = await db('roles').where('id', req.params.id).first();
    res.json({ role: updatedRole });
  } catch (error: any) {
    logger.error('Update role error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/roles/:id
 * 删除角色 - 仅admin
 */
router.delete('/:id', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const role = await db('roles').where('id', req.params.id).first();
    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }

    // 检查是否有用户使用此角色
    const userCount = await db('user_roles').where('role_id', req.params.id).count('* as count').first();
    if (userCount && Number(userCount.count) > 0) {
      return res.status(400).json({ error: 'Cannot delete role with assigned users' });
    }

    // 删除角色权限
    await rolePermissionRepository.deleteByRoleId(req.params.id);

    // 删除角色
    await db('roles').where('id', req.params.id).delete();
    logger.info(`Role deleted: ${req.params.id}`);

    res.json({ message: 'Role deleted successfully' });
  } catch (error: any) {
    logger.error('Delete role error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
