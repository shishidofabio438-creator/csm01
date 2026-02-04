// 共享API客户端基础配置
// 提供基础的HTTP客户端配置和通用类型

import axios, { AxiosInstance, AxiosError, AxiosRequestConfig } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3004/api';

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface ApiClientConfig {
  baseURL?: string;
  timeout?: number;
}

// 创建基础HTTP客户端
export function createApiClient(config?: ApiClientConfig): AxiosInstance {
  const client = axios.create({
    baseURL: config?.baseURL || API_BASE_URL,
    timeout: config?.timeout || 30000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // 请求拦截器：添加 token
  client.interceptors.request.use((requestConfig) => {
    const accessToken = localStorage.getItem('accessToken');
    if (accessToken) {
      requestConfig.headers.Authorization = `Bearer ${accessToken}`;
    }
    return requestConfig;
  });

  // 响应拦截器：处理错误
  client.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      if (error.response?.status === 401) {
        // Token 过期，尝试刷新
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
          try {
            const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
              refreshToken,
            });
            if (response.data?.accessToken) {
              localStorage.setItem('accessToken', response.data.accessToken);
              // 重试原始请求
              if (error.config) {
                error.config.headers.Authorization = `Bearer ${response.data.accessToken}`;
                return client.request(error.config);
              }
            }
          } catch (refreshError) {
            // 刷新失败，清除 token 并重定向到登录
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            window.location.href = '/login';
            return Promise.reject(refreshError);
          }
        } else {
          // 没有 refresh token，直接重定向到登录
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          window.location.href = '/login';
        }
      }
      return Promise.reject(error);
    }
  );

  return client;
}

// 默认客户端实例
export const httpClient = createApiClient();

// 通用请求方法
export async function get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const response = await httpClient.get<T>(url, config);
  return response.data;
}

export async function post<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
  const response = await httpClient.post<T>(url, data, config);
  return response.data;
}

export async function put<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
  const response = await httpClient.put<T>(url, data, config);
  return response.data;
}

export async function del<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const response = await httpClient.delete<T>(url, config);
  return response.data;
}
