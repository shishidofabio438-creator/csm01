// 统一的数据模型类型定义
// 这些类型与后端数据库结构保持一致

// ==================== 基础类型 ====================

// 健康度等级
export type HealthLevel = 'green' | 'yellow' | 'red';

// 模块运营状态（数据库中的原始状态）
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

// 聚合状态（前端展示用）
export type AggregatedStatus =
  | '运营中'
  | '部分运营中'
  | '运营排期'
  | '运营暂停'
  | '驳回/异常'
  | '未运营';

// 验收状态
export type AcceptanceStatus = 'accepted' | 'pending' | 'not_started';

// 项目验收状态（聚合）
export type ProjectAcceptanceStatus = 'accepted' | 'partial' | 'not_accepted';

// Bug优先级
export type BugPriority = 'high' | 'medium' | 'low';

// Bug状态
export type BugStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

// FAQ状态
export type FAQStatus = 'draft' | 'published' | 'archived';

// 用户角色
export type UserRole = 'admin' | 'manager' | 'csm' | 'faq_reviewer';

// 省份类型
export type ProvinceType = 'domestic' | 'overseas';

// ==================== 用户相关 ====================

export interface User {
  id: string;
  username: string;
  name: string;
  email?: string;
  region?: string;
  avatar_url?: string;
  roles: Role[];
  created_at: string;
  updated_at: string;
}

export interface Role {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface UserRole {
  user_id: string;
  role_id: string;
  created_at: string;
}

// ==================== 医院相关 ====================

export interface Hospital {
  id: string;
  name: string;
  province: string;
  region: string;
  manager_id?: string;
  manager?: User;
  health_level: HealthLevel;
  operation_status_id?: string;
  operation_status?: OperationStatus;
  modules?: Module[];
  created_at: string;
  updated_at: string;
}

// 医院带模块信息（用于列表展示）
export interface HospitalWithModules extends Hospital {
  modules: Module[];
  aggregated_status: AggregatedStatus;
  module_count: number;
  operating_module_count: number;
}

// ==================== 模块相关 ====================

export interface Module {
  id: string;
  hospital_id: string;
  name: string;
  status: ModuleStatus;
  reject_reason?: string;
  start_date: string;
  acceptance_status: AcceptanceStatus;
  created_at: string;
  updated_at: string;
}

export interface ModuleDefinition {
  id: string;
  name: string;
  description?: string;
  linked_project_count?: number;
  created_at: string;
  updated_at: string;
}

// ==================== 运营状态 ====================

export interface OperationStatus {
  id: string;
  value: string;
  label: string;
  color: string;
  color_key: string;
  is_system: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

// ==================== 运营数据 ====================

export interface OperationalData {
  id: string;
  module_id: string;
  hospital_id: string;
  date: string;
  yesterday_usage: number;
  last_week_usage: number;
  created_at: string;
  updated_at: string;
}

export interface OperationLog {
  id: string;
  hospital_id: string;
  date: string;
  content: string;
  operator_id?: string;
  operator?: User;
  created_at: string;
}

// ==================== 时间统计 ====================

export interface TimeStatistics {
  id: string;
  hospital_id: string;
  module_id?: string;
  year: number;
  week_number: number;
  time_spent_hours: number;
  description?: string;
  created_at: string;
  updated_at: string;
}

// ==================== Bug相关 ====================

export interface Bug {
  id: string;
  hospital_id: string;
  module_id?: string;
  title: string;
  description?: string;
  priority: BugPriority;
  status: BugStatus;
  assigned_to?: string;
  assignee?: User;
  created_by?: string;
  creator?: User;
  created_at: string;
  updated_at: string;
}

// ==================== FAQ相关 ====================

export interface FAQ {
  id: string;
  title: string;
  content: string;
  category?: string;
  status: FAQStatus;
  created_by?: string;
  creator?: User;
  reviewed_by?: string;
  reviewer?: User;
  created_at: string;
  updated_at: string;
}

// ==================== 区域和省份 ====================

export interface Region {
  id: string;
  name: string;
  description?: string;
  sort_order: number;
  is_active: boolean;
  provinces?: Province[];
  created_at: string;
  updated_at: string;
}

export interface Province {
  id: string;
  name: string;
  pinyin?: string;
  type: ProvinceType;
  region_id?: string;
  region?: Region;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ==================== Excel导入 ====================

export interface ExcelImportRecord {
  id: string;
  hospital_id: string;
  file_name: string;
  import_type: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  error_message?: string;
  imported_rows: number;
  created_by?: string;
  created_at: string;
  completed_at?: string;
}

// ==================== 仪表板统计 ====================

export interface DashboardStats {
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
  status_distribution: Record<AggregatedStatus, number>;
}

export interface TrendDataPoint {
  date: string;
  [key: string]: string | number;
}

// ==================== 旧版兼容类型（迁移过渡用） ====================

// 旧版Project接口，兼容现有前端代码
// 新代码应使用 HospitalWithModules
export interface Project {
  id: string;
  hospitalName: string;
  province: string;
  region: string;
  manager: {
    id?: string;
    name: string;
    avatar?: string;
  };
  modules: ProjectModule[];
  healthLevel: HealthLevel;
  healthScore?: number;
  operationStatus?: string;
  launchDate?: string;
  operationLogs: ProjectOperationLog[];
}

// 旧版模块接口（camelCase版本）
export interface ProjectModule {
  id: string;
  name: string;
  status: string;
  startDate: string;
  rejectReason?: string;
  acceptanceStatus?: AcceptanceStatus;
}

// 旧版运营日志
export interface ProjectOperationLog {
  id: string;
  date: string;
  content: string;
  operator: string;
}

// ==================== 辅助函数类型 ====================

// 状态颜色配置
export interface StatusColorConfig {
  bg: string;
  text: string;
  dot: string;
  border?: string;
}

// 验收状态配置
export interface AcceptanceStatusConfig {
  label: string;
  bg: string;
  text: string;
  border: string;
}
