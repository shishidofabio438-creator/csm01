// 项目数据服务
// 统一从后端API获取项目数据，不再使用模拟数据

import { apiClient } from '@/services/api';

// 模块状态类型
export type ModuleStatus =
  | "运营中"
  | "试运营"
  | "运营调试"
  | "期初排查"
  | "实施交付"
  | "暂停"
  | "挂起"
  | "运营回复-回复商务"
  | "运营回复-回复实施"
  | "已立项";

// 综合状态类型
export type AggregatedStatus = "运营中" | "部分运营中" | "运营排期" | "运营暂停" | "驳回/异常" | "未运营";

// 健康度类型
export type HealthLevel = "green" | "yellow" | "red";

// 模块数据
export interface Module {
  id: string;
  name: string;
  status: ModuleStatus;
  rejectReason?: string;
  startDate: string;
  yesterdayUsage: number;
  lastWeekUsage: number;
  acceptanceStatus?: "accepted" | "pending" | "not_started";
}

// 运营日志
export interface OperationLog {
  id: string;
  date: string;
  content: string;
  operator: string;
}

// 项目数据（医院+模块）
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
  modules: Module[];
  healthLevel: HealthLevel;
  operationStatus?: string;
  launchDate?: string;
  operationLogs: OperationLog[];
}

// 获取综合状态
export function getAggregatedStatus(modules: Module[]): AggregatedStatus {
  if (modules.length === 0) return "未运营";

  const operatingStatuses = ["运营中", "试运营", "运营调试", "日常运营"];
  const operatingCount = modules.filter(m => operatingStatuses.includes(m.status)).length;
  const rejectedCount = modules.filter(m =>
    m.status === "运营回复-回复商务" || m.status === "运营回复-回复实施"
  ).length;
  const pausedCount = modules.filter(m =>
    m.status === "暂停" || m.status === "挂起"
  ).length;
  const scheduledCount = modules.filter(m =>
    m.status === "期初排查" || m.status === "实施交付" || m.status === "已立项"
  ).length;

  if (operatingCount === modules.length) return "运营中";
  if (operatingCount > 0 && operatingCount < modules.length) return "部分运营中";
  if (rejectedCount > 0) return "驳回/异常";
  if (pausedCount > 0) return "运营暂停";
  if (scheduledCount > 0) return "运营排期";

  return "未运营";
}

// 状态颜色映射
export const statusColorMap: Record<AggregatedStatus, { bg: string; text: string; dot: string }> = {
  "运营中": { bg: "bg-success/10", text: "text-success", dot: "bg-success" },
  "部分运营中": { bg: "bg-blue-500/10", text: "text-blue-600", dot: "bg-blue-500" },
  "运营排期": { bg: "bg-primary/10", text: "text-primary", dot: "bg-primary" },
  "运营暂停": { bg: "bg-warning/10", text: "text-warning", dot: "bg-warning" },
  "驳回/异常": { bg: "bg-destructive/10", text: "text-destructive", dot: "bg-destructive" },
  "未运营": { bg: "bg-muted", text: "text-muted-foreground", dot: "bg-muted-foreground" },
};

// 验收状态配置
export const acceptanceStatusConfig = {
  accepted: { label: "已验收", color: "bg-success/10 text-success border-success/30" },
  pending: { label: "待验收", color: "bg-warning/10 text-warning border-warning/30" },
  not_started: { label: "未开始", color: "bg-muted text-muted-foreground border-border" },
};

// 获取项目验收状态
export function getProjectAcceptanceStatus(modules: Module[]): "accepted" | "pending" | "not_started" {
  if (modules.length === 0) return "not_started";
  const acceptedCount = modules.filter(m => m.acceptanceStatus === "accepted").length;
  if (acceptedCount === modules.length) return "accepted";
  if (acceptedCount > 0) return "pending";
  return "not_started";
}

// 模块类型列表（与数据库 module_definitions 表保持一致）
export const moduleTypes = ["预问诊", "分导诊", "智慧检验", "门诊病历生成", "住院病历质控", "病情分析", "住院病历生成", "AI总检"];

// 区域列表
export const regions = ["全国", "南区", "北区", "上海地区", "杭州地区"];

// 负责人列表（从API获取）
export const managers = ["李华", "陈强", "王敏", "张伟", "刘芳"];

// 将API返回的医院数据转换为项目格式
export function transformHospitalToProject(hospital: any): Project {
  return {
    id: hospital.id,
    hospitalName: hospital.name || hospital.hospitalName,
    province: hospital.province,
    region: hospital.region,
    manager: hospital.manager || { name: '未分配' },
    healthLevel: hospital.healthLevel || 'green',
    operationStatus: hospital.operationStatus || hospital.aggregatedStatus,
    launchDate: hospital.launchDate,
    modules: (hospital.modules || []).map((m: any) => ({
      id: m.id,
      name: m.name,
      status: m.status,
      rejectReason: m.rejectReason || m.reject_reason,
      startDate: m.startDate || m.start_date || new Date().toISOString().split('T')[0],
      yesterdayUsage: m.yesterdayUsage || 0,
      lastWeekUsage: m.lastWeekUsage || 0,
      acceptanceStatus: m.acceptanceStatus || m.acceptance_status || 'not_started',
    })),
    operationLogs: [],
  };
}

// 从API获取所有项目
export async function fetchProjects(): Promise<Project[]> {
  try {
    const response = await apiClient.getHospitalsWithModules();
    if (response.data && Array.isArray(response.data)) {
      return response.data.map(transformHospitalToProject);
    }
    return [];
  } catch (error) {
    console.error('[ProjectService] Failed to fetch projects:', error);
    return [];
  }
}

// 从API获取单个项目
export async function fetchProjectById(id: string): Promise<Project | null> {
  try {
    const response = await apiClient.getHospitalsWithModules();
    if (response.data && Array.isArray(response.data)) {
      const hospital = response.data.find((h: any) => h.id === id);
      if (hospital) {
        return transformHospitalToProject(hospital);
      }
    }
    return null;
  } catch (error) {
    console.error('[ProjectService] Failed to fetch project:', error);
    return null;
  }
}

// 计算漏斗数据
export function calculateFunnelData(projects: Project[]) {
  const statusCounts: Record<AggregatedStatus, number> = {
    "运营中": 0,
    "部分运营中": 0,
    "运营排期": 0,
    "运营暂停": 0,
    "驳回/异常": 0,
    "未运营": 0,
  };

  projects.forEach(project => {
    const status = getAggregatedStatus(project.modules);
    statusCounts[status]++;
  });

  return Object.entries(statusCounts).map(([status, count]) => ({
    status: status as AggregatedStatus,
    count,
    color: statusColorMap[status as AggregatedStatus],
  }));
}

// 计算统计数据
export function calculateStats(projects: Project[]) {
  const totalProjects = projects.length;
  const totalModules = projects.reduce((sum, p) => sum + p.modules.length, 0);
  const operatingProjects = projects.filter(p => {
    const status = getAggregatedStatus(p.modules);
    return status === "运营中" || status === "部分运营中";
  }).length;

  return {
    totalProjects,
    totalModules,
    operatingProjects,
    operatingRate: totalProjects > 0 ? Math.round((operatingProjects / totalProjects) * 100) : 0,
  };
}
