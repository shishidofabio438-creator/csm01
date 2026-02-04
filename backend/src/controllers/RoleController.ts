// 角色控制器
import { Response } from 'express';
import { z } from 'zod';
import { BaseController } from './BaseController';
import { roleRepository } from '../repositories';
import { AuthenticatedRequest } from '../types';

// 验证 schema
const createRoleSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

const updateRoleSchema = createRoleSchema.partial();

export class RoleController extends BaseController {
  /**
   * 获取角色列表
   */
  async getRoles(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const roles = await roleRepository.findAllWithUserCount();
      return res.json({ roles });
    } catch (error: any) {
      return this.handleError(res, error, 'Get roles error');
    }
  }

  /**
   * 获取角色详情
   */
  async getRoleById(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const role = await roleRepository.findById(req.params.id);

      if (!role) {
        return this.notFound(res, 'Role not found');
      }

      const userCount = await roleRepository.getUserCount(req.params.id);

      return res.json({ role: { ...role, userCount } });
    } catch (error: any) {
      return this.handleError(res, error, 'Get role error');
    }
  }

  /**
   * 创建角色
   */
  async createRole(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const data = createRoleSchema.parse(req.body);

      // 检查角色名是否已存在
      const existingRole = await roleRepository.findByName(data.name);
      if (existingRole) {
        return this.error(res, 'Role name already exists', 409);
      }

      const role = await roleRepository.create(data as any);

      return res.status(201).json({ role });
    } catch (error: any) {
      return this.handleError(res, error, 'Create role error');
    }
  }

  /**
   * 更新角色
   */
  async updateRole(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const data = updateRoleSchema.parse(req.body);

      const existingRole = await roleRepository.findById(req.params.id);
      if (!existingRole) {
        return this.notFound(res, 'Role not found');
      }

      // 检查新名称是否与其他角色冲突
      if (data.name) {
        const roleWithName = await roleRepository.findByName(data.name);
        if (roleWithName && roleWithName.id !== req.params.id) {
          return this.error(res, 'Role name already exists', 409);
        }
      }

      const role = await roleRepository.update(req.params.id, data as any);

      return res.json({ role });
    } catch (error: any) {
      return this.handleError(res, error, 'Update role error');
    }
  }

  /**
   * 删除角色
   */
  async deleteRole(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const role = await roleRepository.findById(req.params.id);
      if (!role) {
        return this.notFound(res, 'Role not found');
      }

      // 检查是否有关联用户
      const hasUsers = await roleRepository.hasUsers(req.params.id);
      if (hasUsers) {
        return this.error(res, 'Cannot delete role with assigned users');
      }

      await roleRepository.delete(req.params.id);

      return this.noContent(res);
    } catch (error: any) {
      return this.handleError(res, error, 'Delete role error');
    }
  }
}

export const roleController = new RoleController();
