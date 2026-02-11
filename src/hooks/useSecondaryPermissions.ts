import { useMemo, useState, useEffect } from 'react';
import { useAuth } from './useAuth';
import { DEFAULT_SECONDARY_PERMISSIONS } from '@/config/secondaryPermissions';
import { apiClient } from '@/services/api';

/**
 * 二级权限检查Hook
 * 用于检查用户是否有权限访问特定页面的二级标签页
 */
export function useSecondaryPermissions(pageKey: string) {
  const { user } = useAuth();
  const [roleSecondaryPermissions, setRoleSecondaryPermissions] = useState<Record<string, Record<string, string[]>>>({});
  const [isLoading, setIsLoading] = useState(true);

  // 加载所有角色的二级权限
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const permissions = await apiClient.getAllRoleSecondaryPermissions();
        setRoleSecondaryPermissions(permissions);
      } catch (error) {
        // 加载失败时使用默认配置
        console.error('Failed to load secondary permissions:', error);
        setRoleSecondaryPermissions(DEFAULT_SECONDARY_PERMISSIONS);
      } finally {
        setIsLoading(false);
      }
    };

    loadPermissions();
  }, []);

  const userRoles = useMemo(() => {
    return user?.roles?.map((r: any) => r.name || r) || [];
  }, [user]);

  /**
   * 检查用户是否有权限访问某个二级页面
   */
  const hasPermission = useMemo(() => {
    return (secondaryPageKey: string): boolean => {
      // 管理员拥有所有权限
      if (userRoles.includes('admin')) {
        return true;
      }

      // 检查用户的任一角色是否有该权限
      return userRoles.some(role => {
        const rolePermissions = roleSecondaryPermissions[role]?.[pageKey] || [];
        return rolePermissions.includes(secondaryPageKey);
      });
    };
  }, [userRoles, pageKey, roleSecondaryPermissions]);

  /**
   * 获取用户可访问的所有二级页面
   */
  const accessiblePages = useMemo(() => {
    return (allPages: string[]): string[] => {
      return allPages.filter(page => hasPermission(page));
    };
  }, [hasPermission]);

  /**
   * 获取第一个可访问的二级页面（用作默认值）
   */
  const getDefaultPage = useMemo(() => {
    return (allPages: string[]): string | null => {
      const accessible = accessiblePages(allPages);
      return accessible.length > 0 ? accessible[0] : null;
    };
  }, [accessiblePages]);

  return {
    hasPermission,
    accessiblePages,
    getDefaultPage,
    userRoles,
    isLoading,
  };
}
