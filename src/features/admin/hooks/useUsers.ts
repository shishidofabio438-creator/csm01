// 用户管理 Hook
import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '@/services/api';
import { toast } from 'sonner';
import type { DbUser, DbRole } from '../types';

export interface UseUsersReturn {
  users: DbUser[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createUser: (data: CreateUserData) => Promise<DbUser | null>;
  updateUser: (id: string, data: UpdateUserData) => Promise<DbUser | null>;
  deleteUser: (id: string) => Promise<boolean>;
  assignRoles: (userId: string, roleIds: string[]) => Promise<DbUser | null>;
}

export interface CreateUserData {
  name: string;
  username: string;
  email?: string;
  password: string;
  region?: string;
  roleIds?: string[];
}

export interface UpdateUserData {
  name?: string;
  email?: string;
  region?: string;
}

export function useUsers(): UseUsersReturn {
  const [users, setUsers] = useState<DbUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getUsers();
      setUsers(data);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || '获取用户列表失败';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createUser = useCallback(async (data: CreateUserData): Promise<DbUser | null> => {
    try {
      const newUser = await apiClient.createUser(data);
      setUsers(prev => [...prev, newUser]);
      toast.success(`用户 "${data.name}" 已创建`);
      return newUser;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || '创建用户失败';
      toast.error(errorMsg);
      return null;
    }
  }, []);

  const updateUser = useCallback(async (id: string, data: UpdateUserData): Promise<DbUser | null> => {
    try {
      const updatedUser = await apiClient.updateUser(id, data);
      setUsers(prev => prev.map(u => u.id === id ? updatedUser : u));
      toast.success(`用户信息已更新`);
      return updatedUser;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || '更新用户失败';
      toast.error(errorMsg);
      return null;
    }
  }, []);

  const deleteUser = useCallback(async (id: string): Promise<boolean> => {
    const user = users.find(u => u.id === id);
    try {
      await apiClient.deleteUser(id);
      setUsers(prev => prev.filter(u => u.id !== id));
      toast.success(`用户 "${user?.name || ''}" 已删除`);
      return true;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || '删除用户失败';
      toast.error(errorMsg);
      return false;
    }
  }, [users]);

  const assignRoles = useCallback(async (userId: string, roleIds: string[]): Promise<DbUser | null> => {
    try {
      const updatedUser = await apiClient.assignRolesToUser(userId, roleIds);
      setUsers(prev => prev.map(u => u.id === userId ? updatedUser : u));
      toast.success('用户角色已更新');
      return updatedUser;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || '分配角色失败';
      toast.error(errorMsg);
      return null;
    }
  }, []);

  return {
    users,
    loading,
    error,
    refresh,
    createUser,
    updateUser,
    deleteUser,
    assignRoles,
  };
}
