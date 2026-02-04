// frontend/src/hooks/useAuth.ts

import { useState, useCallback, useEffect } from 'react';
import { apiClient } from '@/services/api';

interface User {
  id: string;
  name: string;
  username: string;
  email?: string;
  roles: Array<{ id: string; name: string; description?: string }>;
  region?: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export const useAuth = () => {
  const [state, setState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,
  });

  // 初始化：检查是否已登录
  useEffect(() => {
    const initAuth = async () => {
      if (apiClient.isAuthenticated()) {
        try {
          const user = await apiClient.getCurrentUser();
          setState({
            user,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
        } catch (error: any) {
          setState({
            user: null,
            isAuthenticated: false,
            isLoading: false,
            error: error.message,
          });
          apiClient.clearTokens();
        }
      } else {
        setState((prev) => ({
          ...prev,
          isLoading: false,
        }));
      }
    };

    initAuth();
  }, []);

  // 注册 - 已禁用
  const register = useCallback(
    async (data: {
      name: string;
      email: string;
      password: string;
      role?: string;
      region?: string;
    }) => {
      throw new Error('User registration is disabled. Please contact administrator.');
    },
    []
  );

  // 登录
  const login = useCallback(async (username: string, password: string) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const response = await apiClient.login(username, password);
      setState({
        user: response.user,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
      return response;
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || error.message;
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: errorMessage,
      }));
      throw error;
    }
  }, []);

  // 登出
  const logout = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true }));
    try {
      await apiClient.logout();
      setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
    } catch (error: any) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: error.message,
      }));
    }
  }, []);

  return {
    ...state,
    register,
    login,
    logout,
  };
};
