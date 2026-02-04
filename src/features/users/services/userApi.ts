// 用户模块 API 服务
import { apiClient } from '@/services/api';
import type { User, CreateUserData, UpdateUserData } from '../types';

/**
 * 用户API服务
 */
export const userApi = {
  /**
   * 获取所有用户
   */
  getAll: async (): Promise<User[]> => {
    return apiClient.getUsers();
  },

  /**
   * 根据ID获取用户
   */
  getById: async (id: string): Promise<User> => {
    return apiClient.getUserById(id);
  },

  /**
   * 创建用户
   */
  create: async (data: CreateUserData): Promise<User> => {
    return apiClient.createUser(data);
  },

  /**
   * 更新用户
   */
  update: async (id: string, data: UpdateUserData): Promise<User> => {
    return apiClient.updateUser(id, data);
  },

  /**
   * 删除用户
   */
  delete: async (id: string): Promise<void> => {
    return apiClient.deleteUser(id);
  },

  /**
   * 分配角色给用户
   */
  assignRoles: async (userId: string, roleIds: string[]): Promise<User> => {
    return apiClient.assignRolesToUser(userId, roleIds);
  },
};

export default userApi;
