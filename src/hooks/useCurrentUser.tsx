// 当前用户 Hook
// 从后端API获取当前登录用户信息

import { useState, useEffect, useCallback, createContext, useContext } from 'react';
import { apiClient } from '@/services/api';

// 用户角色类型
export type UserRole = "admin" | "manager" | "csm" | "faq_reviewer";

// 角色信息
export interface Role {
  id: string;
  name: string;
  description?: string;
}

// 当前用户信息
export interface CurrentUser {
  id: string;
  name: string;
  username: string;
  email?: string;
  region?: string;
  roles: Role[];
}

// 角色标签配置
export const roleLabels: Record<string, { label: string; class: string }> = {
  admin: { label: "管理员", class: "bg-destructive/10 text-destructive border-destructive/30" },
  manager: { label: "区域负责人", class: "bg-primary/10 text-primary border-primary/30" },
  csm: { label: "CSM", class: "bg-success/10 text-success border-success/30" },
  faq_reviewer: { label: "FAQ审核员", class: "bg-warning/10 text-warning border-warning/30" },
};

interface UseCurrentUserReturn {
  user: CurrentUser | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  hasRole: (role: string) => boolean;
  isAdmin: boolean;
  refresh: () => Promise<void>;
}

export function useCurrentUser(): UseCurrentUserReturn {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const userData = await apiClient.getCurrentUser();
      if (userData) {
        setUser({
          id: userData.id,
          name: userData.name,
          username: userData.username,
          email: userData.email,
          region: userData.region,
          roles: userData.roles || [],
        });
      } else {
        setUser(null);
      }
    } catch (err: any) {
      // 未登录或token过期
      setUser(null);
      if (err.response?.status !== 401) {
        setError(err.message || '获取用户信息失败');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (apiClient.isAuthenticated()) {
      refresh();
    } else {
      setLoading(false);
    }
  }, [refresh]);

  const hasRole = useCallback((role: string): boolean => {
    if (!user) return false;
    return user.roles.some(r => r.name === role);
  }, [user]);

  const isAdmin = user ? user.roles.some(r => r.name === 'admin') : false;
  const isAuthenticated = !!user;

  return {
    user,
    loading,
    error,
    isAuthenticated,
    hasRole,
    isAdmin,
    refresh,
  };
}

// 用户上下文（用于全局共享用户状态）
interface UserContextType extends UseCurrentUserReturn {}

const UserContext = createContext<UserContextType | null>(null);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const userState = useCurrentUser();

  return (
    <UserContext.Provider value={userState}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser(): UserContextType {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}

// 获取用户角色名称列表
export function getUserRoleNames(user: CurrentUser): string[] {
  return user.roles.map(r => r.name);
}

export default useCurrentUser;
