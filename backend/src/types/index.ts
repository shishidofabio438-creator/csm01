export type UserRole = 'admin' | 'manager' | 'csm' | 'faq_reviewer';

import { Request } from 'express';

export interface Role {
  id: string;
  name: string;
  description?: string;
  created_at: Date;
  updated_at: Date;
}

export interface User {
  id: string;
  name: string;
  username: string;
  email?: string;
  roles: Role[];
  region?: string;
  avatar_url?: string;
  created_at: Date;
  updated_at: Date;
}

export interface UserWithPassword extends User {
  password_hash: string;
}

export interface AuthPayload {
  id: string;
  username: string;
  name: string;
  roles: string[];
  region?: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
  region?: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
}

// 医院相关类型
export type ModuleStatus =
  | '运营中'
  | '试运营'
  | '运营调试'
  | '期初排查'
  | '实施交付'
  | '暂停'
  | '挂起'
  | '运营回复-回复商务'
  | '运营回复-回复实施'
  | '已立项';

export type AggregatedStatus = '运营中' | '部分运营中' | '运营排期' | '运营暂停' | '驳回/异常' | '未运营';
export type HealthLevel = 'green' | 'yellow' | 'red';
export type AcceptanceStatus = 'accepted' | 'pending' | 'not_started';

export interface Hospital {
  id: string;
  name: string;
  province: string;
  region: string;
  manager_id?: string;
  health_level: HealthLevel;
  created_at: Date;
  updated_at: Date;
}

export interface Module {
  id: string;
  hospital_id: string;
  name: string;
  status: ModuleStatus;
  reject_reason?: string;
  start_date: Date;
  acceptance_status: AcceptanceStatus;
  created_at: Date;
  updated_at: Date;
}

export interface OperationalData {
  id: string;
  module_id: string;
  hospital_id: string;
  date: Date;
  yesterday_usage: number;
  last_week_usage: number;
  created_at: Date;
  updated_at: Date;
}

export interface OperationLog {
  id: string;
  hospital_id: string;
  date: Date;
  content: string;
  operator_id?: string;
  created_at: Date;
}

export interface TimeStatistics {
  id: string;
  hospital_id: string;
  module_id?: string;
  year: number;
  week_number: number;
  time_spent_hours: number;
  is_post_acceptance: boolean;
  description?: string;
  created_at: Date;
  updated_at: Date;
}

export interface FAQ {
  id: string;
  title: string;
  content: string;
  category?: string;
  status: 'draft' | 'published' | 'archived';
  created_by?: string;
  reviewed_by?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Bug {
  id: string;
  hospital_id: string;
  module_id?: string;
  title: string;
  description?: string;
  priority: 'high' | 'medium' | 'low';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  assigned_to?: string;
  created_by?: string;
  created_at: Date;
  updated_at: Date;
}

export interface ExcelImport {
  id: string;
  hospital_id: string;
  file_name: string;
  import_type: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  error_message?: string;
  imported_rows: number;
  created_by?: string;
  created_at: Date;
  completed_at?: Date;
}

// 医院基线数据
export interface HospitalBaseline {
  id: string;
  hospital_id: string;
  module_name: string;
  daily_registration: number;
  weekly_registration: number;
  monthly_registration: number;
  created_at: Date;
  updated_at: Date;
}

// 模块周运营数据
export interface ModuleWeeklyData {
  id: string;
  hospital_id: string;
  module_name: string;
  year: number;
  week_number: number;
  department_clicks: number;
  usage_rate: number;
  inquiry_count: number;
  fill_rate: number;
  completed_count: number;
  completion_rate: number;
  created_by?: string;
  created_at: Date;
  updated_at: Date;
}

// API 响应类型
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}
