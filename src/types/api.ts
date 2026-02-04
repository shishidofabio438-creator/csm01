// API响应类型定义

// 通用API响应
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

// 分页响应
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

// 认证响应
export interface AuthResponse {
  user: {
    id: string;
    username: string;
    name: string;
    email?: string;
    region?: string;
    roles: Array<{
      id: string;
      name: string;
    }>;
  };
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}

// 医院查询参数
export interface HospitalQueryParams {
  region?: string;
  province?: string;
  health_level?: string;
  status?: string;
  search?: string;
  manager_id?: string;
  limit?: number;
  offset?: number;
}

// 模块查询参数
export interface ModuleQueryParams {
  hospital_id?: string;
  status?: string;
  acceptance_status?: string;
  limit?: number;
  offset?: number;
}

// Bug查询参数
export interface BugQueryParams {
  hospital_id?: string;
  module_id?: string;
  status?: string;
  priority?: string;
  assigned_to?: string;
  limit?: number;
  offset?: number;
}

// FAQ查询参数
export interface FAQQueryParams {
  category?: string;
  status?: string;
  search?: string;
  limit?: number;
  offset?: number;
}

// 运营数据查询参数
export interface OperationalDataQueryParams {
  hospital_id?: string;
  module_id?: string;
  start_date?: string;
  end_date?: string;
  limit?: number;
  offset?: number;
}

// 时间统计查询参数
export interface TimeStatisticsQueryParams {
  hospital_id?: string;
  module_id?: string;
  year?: number;
  week_number?: number;
  limit?: number;
  offset?: number;
}

// 创建医院请求
export interface CreateHospitalRequest {
  name: string;
  province: string;
  region: string;
  manager_id?: string;
  health_level?: 'green' | 'yellow' | 'red';
}

// 更新医院请求
export interface UpdateHospitalRequest {
  name?: string;
  province?: string;
  region?: string;
  manager_id?: string;
  health_level?: 'green' | 'yellow' | 'red';
  operation_status_id?: string;
}

// 创建模块请求
export interface CreateModuleRequest {
  hospital_id: string;
  name: string;
  status: string;
  start_date: string;
  reject_reason?: string;
  acceptance_status?: 'accepted' | 'pending' | 'not_started';
}

// 更新模块请求
export interface UpdateModuleRequest {
  name?: string;
  status?: string;
  start_date?: string;
  reject_reason?: string;
  acceptance_status?: 'accepted' | 'pending' | 'not_started';
}

// 创建Bug请求
export interface CreateBugRequest {
  hospital_id: string;
  module_id?: string;
  title: string;
  description?: string;
  priority: 'high' | 'medium' | 'low';
  status?: 'open' | 'in_progress' | 'resolved' | 'closed';
  assigned_to?: string;
}

// 更新Bug请求
export interface UpdateBugRequest {
  title?: string;
  description?: string;
  priority?: 'high' | 'medium' | 'low';
  status?: 'open' | 'in_progress' | 'resolved' | 'closed';
  assigned_to?: string;
}

// 创建FAQ请求
export interface CreateFAQRequest {
  title: string;
  content: string;
  category?: string;
  status?: 'draft' | 'published' | 'archived';
}

// 更新FAQ请求
export interface UpdateFAQRequest {
  title?: string;
  content?: string;
  category?: string;
  status?: 'draft' | 'published' | 'archived';
}

// 创建用户请求
export interface CreateUserRequest {
  name: string;
  username: string;
  email?: string;
  password: string;
  region?: string;
  roleIds?: string[];
}

// 更新用户请求
export interface UpdateUserRequest {
  name?: string;
  email?: string;
  region?: string;
}

// 创建运营数据请求
export interface CreateOperationalDataRequest {
  module_id: string;
  hospital_id: string;
  date: string;
  yesterday_usage: number;
  last_week_usage: number;
}

// 创建运营日志请求
export interface CreateOperationLogRequest {
  date: string;
  content: string;
}

// 创建时间统计请求
export interface CreateTimeStatisticsRequest {
  hospital_id: string;
  module_id?: string;
  year: number;
  week_number: number;
  time_spent_hours: number;
  description?: string;
}

// 仪表板统计响应
export interface DashboardStatsResponse {
  total_hospitals: number;
  operating_hospitals: number;
  total_modules: number;
  operating_modules: number;
  total_bugs: number;
  open_bugs: number;
  health_distribution: {
    green: number;
    yellow: number;
    red: number;
  };
  status_distribution: Record<string, number>;
}

// 趋势数据响应
export interface TrendDataResponse {
  data: Array<{
    date: string;
    [key: string]: string | number;
  }>;
  modules?: string[];
  hospitals?: string[];
}
