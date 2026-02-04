// 角色模块 API 服务
import { apiClient } from '@/services/api';
import type { DbRole } from '../types';

/**
 * 角色API服务
 */
export const roleApi = {
  /**
   * 获取所有角色
   */
  getAll: async (): Promise<DbRole[]> => {
    return apiClient.getRoles();
  },

  /**
   * 根据ID获取角色
   */
  getById: async (id: string): Promise<DbRole> => {
    return apiClient.getRoleById(id);
  },

  /**
   * 创建角色
   */
  create: async (data: { name: string; description?: string }): Promise<DbRole> => {
    return apiClient.createRole(data);
  },

  /**
   * 更新角色
   */
  update: async (id: string, data: { name?: string; description?: string }): Promise<DbRole> => {
    return apiClient.updateRole(id, data);
  },

  /**
   * 删除角色
   */
  delete: async (id: string): Promise<void> => {
    return apiClient.deleteRole(id);
  },

  /**
   * 获取所有角色权限
   */
  getAllPermissions: async (): Promise<Record<string, string[]>> => {
    return apiClient.getAllRolePermissions();
  },

  /**
   * 切换角色权限
   */
  togglePermission: async (roleId: string, menuUrl: string): Promise<void> => {
    return apiClient.toggleRolePermission(roleId, menuUrl);
  },
};

export default roleApi;
