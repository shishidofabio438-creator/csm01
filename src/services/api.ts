// frontend/src/services/api.ts

import axios, { AxiosInstance, AxiosError } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3004/api/v1';

interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

interface PaginatedResponse<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

// 模块字段配置类型
export interface ModuleFieldConfig {
  id: string;
  moduleName: string;
  fieldType: 'baseline' | 'weekly';
  fieldKey: string;
  fieldLabel: string;
  dataType: 'number' | 'text' | 'percentage' | 'date';
  isRequired: boolean;
  isAutoCalculated: boolean;
  calculationFormula?: string;
  dependsOn?: string;
  sortOrder: number;
  defaultValue?: string;
  placeholder?: string;
  unit?: string;
  isSystem: boolean;
}

// 模块数据类型
export interface ModuleFieldData {
  id: string;
  hospitalId: string;
  moduleName: string;
  dataType: 'baseline' | 'weekly';
  year?: number;
  weekNumber?: number;
  data: Record<string, any>;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

// 医院基线字段配置类型
export interface HospitalBaselineConfig {
  id: string;
  category: string;
  categoryLabel: string;
  fieldKey: string;
  fieldLabel: string;
  dataType: string;
  unit?: string;
  placeholder?: string;
  description?: string;
  isRequired: boolean;
  isSystem: boolean;
  sortOrder: number;
}

// 医院基线数据类型
export interface HospitalBaselineData {
  id: string;
  hospitalId: string;
  data: Record<string, any>;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

class ApiClient {
  private client: AxiosInstance;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // 请求拦截器：添加 token
    this.client.interceptors.request.use((config) => {
      if (this.accessToken) {
        config.headers.Authorization = `Bearer ${this.accessToken}`;
      }
      return config;
    });

    // 响应拦截器：处理错误
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        if (error.response?.status === 401) {
          // Token 过期，尝试刷新
          if (this.refreshToken) {
            try {
              const response = await this.refreshAccessToken();
              if (response && response.accessToken) {
                this.setTokens(response.accessToken, this.refreshToken);
                // 重试原始请求
                if (error.config) {
                  return this.client.request(error.config);
                }
              } else {
                throw new Error('Invalid refresh response');
              }
            } catch (refreshError) {
              // 刷新失败，清除 token 并重定向到登录
              this.clearTokens();
              window.location.href = '/login';
              return Promise.reject(refreshError);
            }
          } else {
            // 没有 refresh token，直接重定向到登录
            this.clearTokens();
            window.location.href = '/login';
          }
        }
        return Promise.reject(error);
      }
    );

    // 从 localStorage 恢复 token
    this.restoreTokens();
  }

  // Token 管理
  setTokens(accessToken: string, refreshToken: string) {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
  }

  clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }

  restoreTokens() {
    const accessToken = localStorage.getItem('accessToken');
    const refreshToken = localStorage.getItem('refreshToken');
    if (accessToken && refreshToken) {
      this.accessToken = accessToken;
      this.refreshToken = refreshToken;
    }
  }

  isAuthenticated(): boolean {
    return !!this.accessToken;
  }

  // 认证 API
  async register(data: {
    name: string;
    email: string;
    password: string;
    role?: string;
    region?: string;
  }) {
    throw new Error('User registration is disabled. Please contact administrator.');
  }

  async login(username: string, password: string) {
    const response = await this.client.post<ApiResponse<any>>('/auth/login', {
      username,
      password,
    });
    if (response.data.tokens) {
      this.setTokens(response.data.tokens.accessToken, response.data.tokens.refreshToken);
    }
    return response.data;
  }

  async logout() {
    this.clearTokens();
  }

  async getCurrentUser() {
    const response = await this.client.get<ApiResponse<any>>('/auth/me');
    return response.data.user;
  }

  async changePassword(oldPassword: string, newPassword: string) {
    const response = await this.client.post<ApiResponse<any>>('/auth/change-password', {
      oldPassword,
      newPassword,
    });
    return response.data;
  }

  private async refreshAccessToken() {
    const response = await this.client.post<{ accessToken: string }>('/auth/refresh', {
      refreshToken: this.refreshToken,
    });
    return response.data;
  }

  // 医院 API
  async getHospitals(params?: {
    region?: string;
    province?: string;
    health_level?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }) {
    const response = await this.client.get<PaginatedResponse<any>>('/hospitals', { params });
    return response.data;
  }

  async getHospitalById(id: string) {
    const response = await this.client.get<ApiResponse<any>>(`/hospitals/${id}`);
    return response.data.data;
  }

  async createHospital(data: any) {
    const response = await this.client.post<ApiResponse<any>>('/hospitals', data);
    return response.data.data;
  }

  async updateHospital(id: string, data: any) {
    const response = await this.client.put<ApiResponse<any>>(`/hospitals/${id}`, data);
    return response.data.data;
  }

  async deleteHospital(id: string) {
    await this.client.delete(`/hospitals/${id}`);
  }

  async getHospitalStats() {
    const response = await this.client.get<ApiResponse<any>>('/hospitals/stats/overview');
    return response.data.data;
  }

  async getHospitalsWithModules(params?: {
    region?: string;
    province?: string;
    health_level?: string;
    status?: string;
    search?: string;
    manager_id?: string;
    limit?: number;
    offset?: number;
  }) {
    const response = await this.client.get<PaginatedResponse<any>>('/hospitals/with-modules', { params });
    return response.data;
  }

  // 模块 API
  async getModulesByHospital(hospitalId: string, params?: any) {
    const response = await this.client.get<PaginatedResponse<any>>(
      `/modules/hospital/${hospitalId}`,
      { params }
    );
    return response.data;
  }

  async createModule(data: any) {
    const response = await this.client.post<ApiResponse<any>>('/modules', data);
    return response.data.data;
  }

  async updateModule(id: string, data: any) {
    const response = await this.client.put<ApiResponse<any>>(`/modules/${id}`, data);
    return response.data.data;
  }

  async deleteModule(id: string) {
    await this.client.delete(`/modules/${id}`);
  }

  // 运营数据 API
  async getOperationalData(params?: any) {
    const response = await this.client.get<PaginatedResponse<any>>('/operational-data', { params });
    return response.data;
  }

  async createOperationalData(data: any) {
    const response = await this.client.post<ApiResponse<any>>('/operational-data', data);
    return response.data.data;
  }

  async batchImportOperationalData(data: any[]) {
    const response = await this.client.post<ApiResponse<any>>('/operational-data/batch', data);
    return response.data;
  }

  // 运营日志 API
  async getOperationLogs(hospitalId: string, params?: any) {
    const response = await this.client.get<PaginatedResponse<any>>(
      `/operation-logs/hospital/${hospitalId}`,
      { params }
    );
    return response.data;
  }

  async createOperationLog(hospitalId: string, data: any) {
    const response = await this.client.post<ApiResponse<any>>(
      `/operation-logs/hospital/${hospitalId}`,
      data
    );
    return response.data.data;
  }

  // 时间统计 API
  async getTimeStatistics(params?: any) {
    const response = await this.client.get<PaginatedResponse<any>>('/time-statistics', { params });
    return response.data;
  }

  async createTimeStatistics(data: any) {
    const response = await this.client.post<ApiResponse<any>>('/time-statistics', data);
    return response.data.data;
  }

  async deleteTimeStatistics(id: string) {
    const response = await this.client.delete(`/time-statistics/${id}`);
    return response.data;
  }

  async batchImportTimeStatistics(data: any[]) {
    const response = await this.client.post<ApiResponse<any>>('/time-statistics/batch', data);
    return response.data;
  }

  // FAQ API
  async getFAQs(params?: any) {
    const response = await this.client.get<PaginatedResponse<any>>('/faqs', { params });
    return response.data;
  }

  async getPublishedFAQs(params?: any) {
    const response = await this.client.get<PaginatedResponse<any>>('/faqs/published', { params });
    return response.data;
  }

  async createFAQ(data: any) {
    const response = await this.client.post<ApiResponse<any>>('/faqs', data);
    return response.data.data;
  }

  async updateFAQ(id: string, data: any) {
    const response = await this.client.put<ApiResponse<any>>(`/faqs/${id}`, data);
    return response.data.data;
  }

  async publishFAQ(id: string) {
    const response = await this.client.put<ApiResponse<any>>(`/faqs/${id}/publish`);
    return response.data.data;
  }

  // 缺陷 API
  async getBugs(params?: any) {
    const response = await this.client.get<PaginatedResponse<any>>('/bugs', { params });
    return response.data;
  }

  async createBug(data: any) {
    const response = await this.client.post<ApiResponse<any>>('/bugs', data);
    return response.data.data;
  }

  async updateBug(id: string, data: any) {
    const response = await this.client.put<ApiResponse<any>>(`/bugs/${id}`, data);
    return response.data.data;
  }

  async assignBug(id: string, assignedTo: string) {
    const response = await this.client.put<ApiResponse<any>>(`/bugs/${id}/assign`, {
      assigned_to: assignedTo,
    });
    return response.data.data;
  }

  async updateBugStatus(id: string, status: string) {
    const response = await this.client.put<ApiResponse<any>>(`/bugs/${id}/status`, { status });
    return response.data.data;
  }

  // Excel 导入 API
  async importOperationalData(hospitalId: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);

    const response = await this.client.post<ApiResponse<any>>(
      `/excel-import/hospitals/${hospitalId}/operational-data`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  }

  async importTimeStatistics(hospitalId: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);

    const response = await this.client.post<ApiResponse<any>>(
      `/excel-import/hospitals/${hospitalId}/time-statistics`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  }

  // 仪表板 API
  async getDashboardStats() {
    const response = await this.client.get<ApiResponse<any>>('/dashboard/stats');
    return response.data.data;
  }

  async getOperationalDataTrends(days?: number) {
    const response = await this.client.get<ApiResponse<any>>('/dashboard/trends/operational-data', {
      params: { days },
    });
    return response.data.data;
  }

  async getModuleTrends(moduleName: string, days?: number) {
    const response = await this.client.get<ApiResponse<any>>(
      `/dashboard/trends/module/${moduleName}`,
      { params: { days } }
    );
    return response.data.data;
  }

  async getBugStats() {
    const response = await this.client.get<ApiResponse<any>>('/dashboard/bugs');
    return response.data.data;
  }

  async getRecentActivity(limit?: number) {
    const response = await this.client.get<ApiResponse<any>>('/dashboard/activity', {
      params: { limit },
    });
    return response.data.data;
  }

  // 角色管理 API
  async getRoles() {
    const response = await this.client.get<ApiResponse<any>>('/roles');
    return response.data.roles || [];
  }

  async getRoleById(id: string) {
    const response = await this.client.get<ApiResponse<any>>(`/roles/${id}`);
    return response.data.role;
  }

  async createRole(data: { name: string; description?: string }) {
    const response = await this.client.post<ApiResponse<any>>('/roles', data);
    return response.data.role;
  }

  async updateRole(id: string, data: { name?: string; description?: string }) {
    const response = await this.client.put<ApiResponse<any>>(`/roles/${id}`, data);
    return response.data.role;
  }

  async deleteRole(id: string) {
    const response = await this.client.delete<ApiResponse<any>>(`/roles/${id}`);
    return response.data;
  }

  // 角色权限 API
  async getAllRolePermissions() {
    const response = await this.client.get<ApiResponse<any>>('/roles/permissions');
    return response.data.permissions || {};
  }

  async getRolePermissions(roleId: string) {
    const response = await this.client.get<ApiResponse<any>>(`/roles/${roleId}/permissions`);
    return response.data.permissions || [];
  }

  async setRolePermissions(roleId: string, permissions: string[]) {
    const response = await this.client.put<ApiResponse<any>>(`/roles/${roleId}/permissions`, {
      permissions,
    });
    return response.data;
  }

  async toggleRolePermission(roleId: string, menuUrl: string) {
    const response = await this.client.post<ApiResponse<any>>(`/roles/${roleId}/permissions/toggle`, {
      menuUrl,
    });
    return response.data;
  }

  // 角色二级权限 API
  async getAllRoleSecondaryPermissions() {
    const response = await this.client.get<ApiResponse<any>>('/roles/secondary-permissions');
    return response.data.permissions || {};
  }

  async getRoleSecondaryPermissions(roleId: string) {
    const response = await this.client.get<ApiResponse<any>>(`/roles/${roleId}/secondary-permissions`);
    return response.data.permissions || {};
  }

  async setRoleSecondaryPermissions(roleId: string, pageKey: string, permissions: string[]) {
    const response = await this.client.put<ApiResponse<any>>(
      `/roles/${roleId}/secondary-permissions/${pageKey}`,
      { permissions }
    );
    return response.data;
  }

  async toggleRoleSecondaryPermission(roleId: string, pageKey: string, secondaryKey: string) {
    const response = await this.client.post<ApiResponse<any>>(
      `/roles/${roleId}/secondary-permissions/toggle`,
      { pageKey, secondaryKey }
    );
    return response.data;
  }

  // 用户管理 API
  async getUsers() {
    const response = await this.client.get<ApiResponse<any>>('/users');
    return response.data.users || [];
  }

  async getUserById(id: string) {
    const response = await this.client.get<ApiResponse<any>>(`/users/${id}`);
    return response.data.user;
  }

  async createUser(data: {
    name: string;
    username: string;
    email?: string;
    password: string;
    region?: string;
    roleIds?: string[];
  }) {
    const response = await this.client.post<ApiResponse<any>>('/users', data);
    return response.data.user;
  }

  async updateUser(id: string, data: {
    name?: string;
    email?: string;
    region?: string;
  }) {
    const response = await this.client.put<ApiResponse<any>>(`/users/${id}`, data);
    return response.data.user;
  }

  async deleteUser(id: string) {
    const response = await this.client.delete<ApiResponse<any>>(`/users/${id}`);
    return response.data;
  }

  async assignRolesToUser(userId: string, roleIds: string[]) {
    const response = await this.client.post<ApiResponse<any>>(`/users/${userId}/roles`, {
      roleIds,
    });
    return response.data.user;
  }

  // 运营状态 API
  async getOperationStatuses() {
    const response = await this.client.get<ApiResponse<any>>('/operation-statuses');
    return response.data.statuses || [];
  }

  async createOperationStatus(data: {
    label: string;
    color: string;
    colorKey: string;
  }) {
    const response = await this.client.post<ApiResponse<any>>('/operation-statuses', data);
    return response.data.status;
  }

  async updateOperationStatus(id: string, data: {
    label?: string;
    color?: string;
    colorKey?: string;
  }) {
    const response = await this.client.put<ApiResponse<any>>(`/operation-statuses/${id}`, data);
    return response.data.status;
  }

  async deleteOperationStatus(id: string) {
    const response = await this.client.delete<ApiResponse<any>>(`/operation-statuses/${id}`);
    return response.data;
  }

  // 模块定义 API
  async getModuleDefinitions() {
    const response = await this.client.get<ApiResponse<any>>('/module-definitions');
    return response.data.modules || [];
  }

  async createModuleDefinition(data: {
    name: string;
    description?: string;
  }) {
    const response = await this.client.post<ApiResponse<any>>('/module-definitions', data);
    return response.data.module;
  }

  async updateModuleDefinition(id: string, data: {
    name?: string;
    description?: string;
  }) {
    const response = await this.client.put<ApiResponse<any>>(`/module-definitions/${id}`, data);
    return response.data.module;
  }

  async deleteModuleDefinition(id: string) {
    const response = await this.client.delete<ApiResponse<any>>(`/module-definitions/${id}`);
    return response.data;
  }

  async getModuleHospitals(id: string) {
    const response = await this.client.get<ApiResponse<any>>(`/module-definitions/${id}/hospitals`);
    return response.data.hospitals || [];
  }

  // 区域 API
  async getRegions() {
    const response = await this.client.get<ApiResponse<any>>('/regions');
    return response.data.regions || [];
  }

  async createRegion(data: { name: string; description?: string; sort_order?: number }) {
    const response = await this.client.post<ApiResponse<any>>('/regions', data);
    return response.data.region;
  }

  async updateRegion(id: string, data: { name?: string; description?: string; sort_order?: number }) {
    const response = await this.client.put<ApiResponse<any>>(`/regions/${id}`, data);
    return response.data.region;
  }

  async deleteRegion(id: string) {
    const response = await this.client.delete<ApiResponse<any>>(`/regions/${id}`);
    return response.data;
  }

  // 省份 API
  async getProvinces(params?: { type?: string; region_id?: string; search?: string }) {
    const response = await this.client.get<ApiResponse<any>>('/provinces', { params });
    return response.data.provinces || [];
  }

  async getProvinceMapping() {
    const response = await this.client.get<ApiResponse<any>>('/provinces/mapping');
    return response.data;
  }

  async createProvince(data: {
    name: string;
    pinyin?: string;
    type?: 'domestic' | 'overseas';
    region_id?: string | null;
    sort_order?: number;
  }) {
    const response = await this.client.post<ApiResponse<any>>('/provinces', data);
    return response.data.province;
  }

  async updateProvince(id: string, data: {
    name?: string;
    pinyin?: string;
    type?: 'domestic' | 'overseas';
    region_id?: string | null;
    sort_order?: number;
  }) {
    const response = await this.client.put<ApiResponse<any>>(`/provinces/${id}`, data);
    return response.data.province;
  }

  async deleteProvince(id: string) {
    const response = await this.client.delete<ApiResponse<any>>(`/provinces/${id}`);
    return response.data;
  }

  async reorderProvinces() {
    const response = await this.client.post<ApiResponse<any>>('/provinces/reorder');
    return response.data;
  }

  // 周报 API
  async getWeeklyReports(hospitalId: string, params?: { year?: number; status?: string }) {
    const response = await this.client.get<PaginatedResponse<any>>(
      `/weekly-reports/hospital/${hospitalId}`,
      { params }
    );
    return response.data;
  }

  async getWeeklyReportById(id: string) {
    const response = await this.client.get<ApiResponse<any>>(`/weekly-reports/${id}`);
    return response.data.data;
  }

  async createWeeklyReport(hospitalId: string, data: {
    year: number;
    week_number: number;
    content: string;
    status?: 'draft' | 'submitted';
  }) {
    const response = await this.client.post<ApiResponse<any>>(
      `/weekly-reports/hospital/${hospitalId}`,
      data
    );
    return response.data.data;
  }

  async updateWeeklyReport(id: string, data: { content?: string; status?: 'draft' | 'submitted' }) {
    const response = await this.client.put<ApiResponse<any>>(`/weekly-reports/${id}`, data);
    return response.data.data;
  }

  async reviewWeeklyReport(id: string, data: { status: 'approved' | 'rejected'; review_comment?: string }) {
    const response = await this.client.put<ApiResponse<any>>(`/weekly-reports/${id}/review`, data);
    return response.data.data;
  }

  async deleteWeeklyReport(id: string) {
    const response = await this.client.delete<ApiResponse<any>>(`/weekly-reports/${id}`);
    return response.data;
  }

  // Bug API (补充)
  async getBugsByHospital(hospitalId: string, params?: any) {
    const response = await this.client.get<PaginatedResponse<any>>('/bugs', {
      params: { ...params, hospital_id: hospitalId }
    });
    return response.data;
  }

  // 模块运营数据 API
  async getModuleBaseline(hospitalId: string, moduleName: string) {
    const response = await this.client.get<ApiResponse<any>>(
      `/module-operational/hospitals/${hospitalId}/modules/${encodeURIComponent(moduleName)}/baseline`
    );
    return response.data;
  }

  async saveModuleBaseline(hospitalId: string, moduleName: string, data: {
    daily_registration: number;
    weekly_registration?: number;
    monthly_registration?: number;
  }) {
    const response = await this.client.post<ApiResponse<any>>(
      `/module-operational/hospitals/${hospitalId}/modules/${encodeURIComponent(moduleName)}/baseline`,
      data
    );
    return response.data.data;
  }

  async getModuleWeeklyData(hospitalId: string, moduleName: string, params?: {
    year?: number;
    week_number?: number;
    limit?: number;
    offset?: number;
  }) {
    const response = await this.client.get<PaginatedResponse<any>>(
      `/module-operational/hospitals/${hospitalId}/modules/${encodeURIComponent(moduleName)}/weekly-data`,
      { params }
    );
    return response.data;
  }

  async saveModuleWeeklyData(hospitalId: string, moduleName: string, data: {
    year: number;
    week_number: number;
    department_clicks?: number;
    usage_rate?: number;
    inquiry_count?: number;
    fill_rate?: number;
    completed_count?: number;
    completion_rate?: number;
  }) {
    const response = await this.client.post<ApiResponse<any>>(
      `/module-operational/hospitals/${hospitalId}/modules/${encodeURIComponent(moduleName)}/weekly-data`,
      data
    );
    return response.data.data;
  }

  async deleteModuleWeeklyData(hospitalId: string, moduleName: string, id: string) {
    const response = await this.client.delete<ApiResponse<any>>(
      `/module-operational/hospitals/${hospitalId}/modules/${encodeURIComponent(moduleName)}/weekly-data/${id}`
    );
    return response.data;
  }

  async getModuleStats(hospitalId: string, moduleName: string) {
    const response = await this.client.get<ApiResponse<any>>(
      `/module-operational/hospitals/${hospitalId}/modules/${encodeURIComponent(moduleName)}/stats`
    );
    return response.data.data;
  }

  async getAllModuleBaselines(hospitalId: string) {
    const response = await this.client.get<ApiResponse<any>>(
      `/module-operational/hospitals/${hospitalId}/baselines`
    );
    return response.data.data || [];
  }

  async getAllWeeklyData(params?: {
    hospital_id?: string;
    module_name?: string;
    year?: number;
    week_number?: number;
    limit?: number;
    offset?: number;
  }) {
    const response = await this.client.get<PaginatedResponse<any>>(
      `/module-operational/weekly-data`,
      { params }
    );
    return response.data;
  }

  // 模块状态 API
  async getModuleStatuses() {
    const response = await this.client.get<ApiResponse<any>>('/module-statuses');
    return response.data.statuses || [];
  }

  async createModuleStatus(data: {
    value: string;
    label: string;
    color: string;
    colorKey: string;
    category: 'operating' | 'scheduled' | 'paused' | 'rejected';
  }) {
    const response = await this.client.post<ApiResponse<any>>('/module-statuses', data);
    return response.data.data;
  }

  async updateModuleStatus(id: string, data: {
    label?: string;
    color?: string;
    colorKey?: string;
    category?: 'operating' | 'scheduled' | 'paused' | 'rejected';
    sortOrder?: number;
  }) {
    const response = await this.client.put<ApiResponse<any>>(`/module-statuses/${id}`, data);
    return response.data.data;
  }

  async deleteModuleStatus(id: string) {
    await this.client.delete(`/module-statuses/${id}`);
  }

  // ==================== 模块字段配置 API ====================

  /**
   * 获取所有模块名称列表
   */
  async getModuleFieldModules() {
    const response = await this.client.get<ApiResponse<string[]>>('/module-fields/modules');
    return response.data.data || [];
  }

  /**
   * 获取所有字段配置（按模块分组）
   */
  async getAllModuleFieldConfigs() {
    const response = await this.client.get<ApiResponse<Record<string, { baseline: ModuleFieldConfig[]; weekly: ModuleFieldConfig[] }>>>('/module-fields/configs');
    return response.data.data || {};
  }

  /**
   * 获取指定模块的字段配置
   */
  async getModuleFieldConfigs(moduleName: string, fieldType?: 'baseline' | 'weekly') {
    const params = fieldType ? { fieldType } : {};
    const response = await this.client.get<ApiResponse<ModuleFieldConfig[]>>(`/module-fields/configs/${encodeURIComponent(moduleName)}`, { params });
    return response.data.data || [];
  }

  /**
   * 创建字段配置
   */
  async createModuleFieldConfig(data: Omit<ModuleFieldConfig, 'id' | 'isSystem'>) {
    const response = await this.client.post<ApiResponse<ModuleFieldConfig>>('/module-fields/configs', data);
    return response.data.data;
  }

  /**
   * 更新字段配置
   */
  async updateModuleFieldConfig(id: string, data: Partial<ModuleFieldConfig>) {
    const response = await this.client.put<ApiResponse<ModuleFieldConfig>>(`/module-fields/configs/${id}`, data);
    return response.data.data;
  }

  /**
   * 删除字段配置
   */
  async deleteModuleFieldConfig(id: string) {
    await this.client.delete(`/module-fields/configs/${id}`);
  }

  /**
   * 获取基线数据
   */
  async getModuleFieldBaseline(hospitalId: string, moduleName: string) {
    const response = await this.client.get<ApiResponse<ModuleFieldData | null>>(`/module-fields/data/${hospitalId}/${encodeURIComponent(moduleName)}/baseline`);
    return response.data.data;
  }

  /**
   * 保存基线数据
   */
  async saveModuleFieldBaseline(hospitalId: string, moduleName: string, data: Record<string, any>) {
    const response = await this.client.post<ApiResponse<ModuleFieldData>>(`/module-fields/data/${hospitalId}/${encodeURIComponent(moduleName)}/baseline`, data);
    return response.data.data;
  }

  /**
   * 获取周数据列表
   */
  async getModuleFieldWeeklyData(hospitalId: string, moduleName: string, params?: { year?: number; weekNumber?: number; limit?: number; offset?: number }) {
    const response = await this.client.get<{ data: ModuleFieldData[]; total: number }>(`/module-fields/data/${hospitalId}/${encodeURIComponent(moduleName)}/weekly`, { params });
    return response.data;
  }

  /**
   * 保存周数据
   */
  async saveModuleFieldWeeklyData(hospitalId: string, moduleName: string, data: { year: number; weekNumber: number; [key: string]: any }) {
    const response = await this.client.post<ApiResponse<ModuleFieldData>>(`/module-fields/data/${hospitalId}/${encodeURIComponent(moduleName)}/weekly`, data);
    return response.data.data;
  }

  /**
   * 删除周数据
   */
  async deleteModuleFieldWeeklyData(id: string) {
    await this.client.delete(`/module-fields/data/${id}`);
  }

  /**
   * 获取医院所有模块的基线数据
   */
  async getAllModuleFieldBaselines(hospitalId: string) {
    const response = await this.client.get<ApiResponse<Record<string, ModuleFieldData>>>(`/module-fields/data/${hospitalId}/baselines`);
    return response.data.data || {};
  }

  // ==================== 医院基线数据 API ====================

  /**
   * 医院基线字段配置类型
   */
  // 定义在类外部

  /**
   * 获取所有医院基线字段配置
   */
  async getHospitalBaselineConfigs() {
    const response = await this.client.get<{ configs: HospitalBaselineConfig[] }>('/hospital-baseline/configs');
    return response.data.configs || [];
  }

  /**
   * 获取按分类分组的医院基线字段配置
   */
  async getHospitalBaselineConfigsGrouped() {
    const response = await this.client.get<{ configs: Record<string, HospitalBaselineConfig[]> }>('/hospital-baseline/configs/grouped');
    return response.data.configs || {};
  }

  /**
   * 创建医院基线字段配置
   */
  async createHospitalBaselineConfig(data: {
    category: string;
    categoryLabel: string;
    fieldKey: string;
    fieldLabel: string;
    dataType?: string;
    unit?: string;
    placeholder?: string;
    description?: string;
    isRequired?: boolean;
  }) {
    const response = await this.client.post<ApiResponse<HospitalBaselineConfig>>('/hospital-baseline/configs', data);
    return response.data.data;
  }

  /**
   * 更新医院基线字段配置
   */
  async updateHospitalBaselineConfig(id: string, data: Partial<{
    fieldLabel: string;
    dataType: string;
    unit: string;
    placeholder: string;
    description: string;
    isRequired: boolean;
    sortOrder: number;
  }>) {
    const response = await this.client.put<ApiResponse<HospitalBaselineConfig>>(`/hospital-baseline/configs/${id}`, data);
    return response.data.data;
  }

  /**
   * 删除医院基线字段配置
   */
  async deleteHospitalBaselineConfig(id: string) {
    await this.client.delete(`/hospital-baseline/configs/${id}`);
  }

  /**
   * 获取医院基线数据
   */
  async getHospitalBaselineData(hospitalId: string) {
    const response = await this.client.get<{ data: HospitalBaselineData | null }>(`/hospital-baseline/data/${hospitalId}`);
    return response.data.data;
  }

  /**
   * 保存医院基线数据
   */
  async saveHospitalBaselineData(hospitalId: string, data: Record<string, any>) {
    const response = await this.client.post<{ data: HospitalBaselineData }>(`/hospital-baseline/data/${hospitalId}`, { data });
    return response.data.data;
  }

  /**
   * 获取医院基线数据中的特定字段值
   */
  async getHospitalBaselineValues(hospitalId: string, fields: string[]) {
    const response = await this.client.get<{ data: Record<string, any> }>(`/hospital-baseline/data/${hospitalId}/values`, {
      params: { fields: fields.join(',') }
    });
    return response.data.data || {};
  }

  /**
   * 获取医院健康度详情
   */
  async getHospitalHealthScore(hospitalId: string) {
    const response = await this.client.get<{ data: any }>(`/hospitals/${hospitalId}/health-score`);
    return response.data.data;
  }
}

export const apiClient = new ApiClient();
