// 医院模块类型定义
// 与后端API返回格式保持一致（camelCase）

// 聚合运营状态类型（由后端根据模块状态计算）
export type AggregatedStatus = "运营中" | "部分运营中" | "运营排期" | "运营暂停" | "驳回/异常" | "未运营";

// 健康等级
export type HealthLevel = "green" | "yellow" | "red";

// 运营状态选项（从数据库加载）
export interface OperationStatusOption {
  id?: string;
  value: string;
  label: string;
  color: string;
  colorKey?: string;
  isSystem?: boolean;
  sortOrder?: number;
}

// 医院管理员信息
export interface HospitalManager {
  id: string | null;
  name: string;
}

// 医院模块信息
export interface HospitalModule {
  id: string;
  hospitalId: string;
  name: string;
  status: string;
  rejectReason?: string;
  startDate: string;
  acceptanceStatus: "accepted" | "pending" | "not_started";
  createdAt: string;
  updatedAt: string;
}

// 医院基础数据（与后端API返回格式一致）
export interface Hospital {
  id: string;
  name: string;
  province: string;
  region: string;
  managerId?: string | null;
  managerName?: string;
  manager?: HospitalManager;
  healthLevel?: HealthLevel;
  operationStatus?: AggregatedStatus | string;
  launchDate?: string | null;
  modules?: HospitalModule[];
  aggregatedStatus?: AggregatedStatus | string;
  createdAt: string;
  updatedAt?: string;
}

// 前端显示用的扩展字段（由前端计算，不存储在数据库）
export interface HospitalDisplay extends Hospital {
  code?: string;  // 前端生成的编号，如 RD-001
  locationType?: "domestic" | "overseas";  // 根据province判断
  country?: string;  // 海外时的国家名称
}

// 医院表单数据
export interface HospitalForm {
  name: string;
  locationType: "domestic" | "overseas";
  country: string;
  province: string;
  region: string;
  manager: string;
}

// 医院表单错误
export interface HospitalFormErrors {
  name: string;
  province: string;
  country: string;
  region: string;
  manager: string;
}

// 创建医院数据（发送给后端）
export interface CreateHospitalData {
  name: string;
  province: string;
  region: string;
  manager_id?: string | null;
  health_level?: HealthLevel;
  launch_date?: string | null;
}

// 更新医院数据（发送给后端）
export interface UpdateHospitalData {
  name?: string;
  province?: string;
  region?: string;
  manager_id?: string | null;
  health_level?: HealthLevel;
  launch_date?: string | null;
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

// 医院统计数据
export interface HospitalStats {
  totalHospitals: number;
  totalModules: number;
  verifiedHospitals: number;
  byRegion?: Record<string, number>;
  byStatus?: Record<string, number>;
}

// 海外国家列表（用于判断locationType）
export const OVERSEAS_COUNTRIES = [
  "墨西哥", "美国", "日本", "韩国", "新加坡", "德国", "英国", "澳大利亚"
];

// 判断是否为海外医院
export function isOverseasHospital(province: string): boolean {
  return OVERSEAS_COUNTRIES.includes(province);
}

// 将API返回的Hospital转换为显示用的HospitalDisplay
export function toHospitalDisplay(hospital: Hospital, index?: number): HospitalDisplay {
  const isOverseas = isOverseasHospital(hospital.province);
  return {
    ...hospital,
    code: `RD-${String((index ?? 0) + 1).padStart(3, '0')}`,
    locationType: isOverseas ? 'overseas' : 'domestic',
    country: isOverseas ? hospital.province : undefined,
  };
}
