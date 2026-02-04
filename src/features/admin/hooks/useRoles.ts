// 角色管理 Hook
import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '@/services/api';
import { toast } from 'sonner';
import {
  getAllRolePermissions,
  saveAllRolePermissions,
  deleteRolePermissions,
  convertDbRoleToDisplay,
  type RoleDefinition,
} from '@/utils/rolePermissions';
import type { DbRole } from '../types';

export interface UseRolesReturn {
  dbRoles: DbRole[];
  allRoles: RoleDefinition[];
  rolePermissions: Record<string, string[]>;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createRole: (data: CreateRoleData) => Promise<DbRole | null>;
  deleteRole: (id: string, name: string) => Promise<boolean>;
  toggleRoleMenu: (roleKey: string, menuUrl: string) => void;
  setRolePermissions: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
  setAllRoles: React.Dispatch<React.SetStateAction<RoleDefinition[]>>;
  setDbRoles: React.Dispatch<React.SetStateAction<DbRole[]>>;
}

export interface CreateRoleData {
  name: string;
  description?: string;
}

// 系统预设角色（不可删除）
const SYSTEM_ROLE_NAMES = ['admin', 'manager', 'csm', 'faq_reviewer'];

export function useRoles(): UseRolesReturn {
  const [dbRoles, setDbRoles] = useState<DbRole[]>([]);
  const [allRoles, setAllRoles] = useState<RoleDefinition[]>([]);
  const [rolePermissions, setRolePermissions] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const roles = await apiClient.getRoles();
      setDbRoles(roles);

      // 转换为前端显示格式
      const displayRoles = roles.map(convertDbRoleToDisplay);
      setAllRoles(displayRoles);

      // 加载权限配置
      const permissions = getAllRolePermissions();
      setRolePermissions(permissions);

    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || '获取角色列表失败';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createRole = useCallback(async (data: CreateRoleData): Promise<DbRole | null> => {
    try {
      const newRoleFromApi = await apiClient.createRole(data);

      // 将新角色转换为前端显示格式
      const newRole = convertDbRoleToDisplay(newRoleFromApi);

      // 为新角色添加默认权限（空权限）
      const updatedPermissions = {
        ...rolePermissions,
        [newRole.key]: [],
      };
      saveAllRolePermissions(updatedPermissions);

      // 更新本地状态
      setAllRoles(prev => [...prev, newRole]);
      setRolePermissions(updatedPermissions);
      setDbRoles(prev => [...prev, newRoleFromApi]);

      toast.success(`角色 "${data.name}" 已创建，请配置菜单权限`);
      return newRoleFromApi;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || '创建角色失败';
      toast.error(errorMsg);
      return null;
    }
  }, [rolePermissions]);

  const deleteRole = useCallback(async (id: string, name: string): Promise<boolean> => {
    // 检查是否为系统预设角色
    if (SYSTEM_ROLE_NAMES.includes(name)) {
      toast.error(`系统预设角色 "${name}" 不可删除`);
      return false;
    }

    try {
      await apiClient.deleteRole(id);

      // 删除角色的权限配置
      deleteRolePermissions(name);

      // 更新本地状态
      setDbRoles(prev => prev.filter(r => r.id !== id));
      setAllRoles(prev => prev.filter(r => r.key !== name));

      // 更新权限状态
      setRolePermissions(prev => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });

      toast.success(`角色 "${name}" 已删除`);
      return true;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || '删除角色失败';
      if (errorMsg.includes('assigned users') || errorMsg.includes('关联')) {
        toast.error(`角色 "${name}" 下有关联用户，无法删除`);
      } else {
        toast.error(errorMsg);
      }
      return false;
    }
  }, []);

  const toggleRoleMenu = useCallback((roleKey: string, menuUrl: string) => {
    setRolePermissions(prev => {
      const currentPerms = prev[roleKey] || [];
      const hasMenu = currentPerms.includes(menuUrl);

      const newPerms = hasMenu
        ? currentPerms.filter(m => m !== menuUrl)
        : [...currentPerms, menuUrl];

      const updatedPermissions = {
        ...prev,
        [roleKey]: newPerms,
      };

      saveAllRolePermissions(updatedPermissions);

      return updatedPermissions;
    });
  }, []);

  return {
    dbRoles,
    allRoles,
    rolePermissions,
    loading,
    error,
    refresh,
    createRole,
    deleteRole,
    toggleRoleMenu,
    setRolePermissions,
    setAllRoles,
    setDbRoles,
  };
}

export { SYSTEM_ROLE_NAMES };
