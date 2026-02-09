// ============================================================
// 桥接文件 - 从新位置重新导出类型和工具函数
// 模拟数据已移除，请使用 API 获取真实数据
// ============================================================

// 从类型文件重新导出
export type {
  ModuleStatus,
  AggregatedStatus,
  HealthLevel,
  ProjectAcceptanceStatus,
  AcceptanceStatus,
} from '@/types/models';

// 从旧版兼容类型导出（用于迁移过渡）
export type { Project, ProjectModule as Module, ProjectOperationLog as OperationLog } from '@/types/models';

// 从工具函数重新导出
export {
  getAggregatedStatus,
  statusColorMap,
  getProjectAcceptanceStatus,
  acceptanceStatusConfig,
  calculateFunnelData,
} from '@/utils/statusUtils';

// 模块类型常量（与数据库 module_definitions 表保持一致）
export const moduleTypes = ["预问诊", "分导诊", "智慧检验", "门诊病历生成", "住院病历质控", "病情分析", "住院病历生成", "AI总检"] as const;
export type ModuleType = typeof moduleTypes[number];

// ============================================================
// 以下为已废弃的模拟数据 - 请使用 API 替代
// ============================================================

/** @deprecated 请使用 useHospitals() hook 或 getHospitalsWithModules() 获取真实数据 */
export const mockProjects: any[] = [];

/** @deprecated 请使用 getOperationalDataTrends() 获取真实数据 */
export const trendData: any[] = [];

/** @deprecated 请使用 useUsers() hook 或 getUsers() 获取真实数据 */
export const managers: string[] = [];

/** @deprecated 请使用 useRegionNames() hook 或 getRegionNames() 获取真实数据 */
export const regions: string[] = [];

/** @deprecated 请使用 getModuleTrends() 获取真实数据 */
export function getModuleTrendData(_moduleName: string) {
  console.warn('[DEPRECATED] getModuleTrendData: 请使用 getModuleTrends() 从 API 获取数据');
  return { data: [], hospitals: [] };
}

/** @deprecated 请使用 getDashboardStats() 获取真实数据 */
export function calculateStats(_projects: any[]) {
  console.warn('[DEPRECATED] calculateStats: 请使用 getDashboardStats() 从 API 获取数据');
  return {
    totalHospitals: 0,
    verifiedHospitals: 0,
    totalModules: 0,
    newHospitalsThisWeek: 0,
    newModulesThisWeek: 0,
  };
}

/** @deprecated 请使用 createHospital() 创建医院 */
export function addProject(_project: any): void {
  console.warn('[DEPRECATED] addProject: 请使用 createHospital() API 创建医院');
}
