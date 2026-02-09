// ============================================================
// 桥接文件 - 主数据配置
// 模拟数据已移除，请使用 API 获取真实数据
// ============================================================

import { getFullPinyin, getPinyinInitials as getPinyinInitialsFromLib } from '@/utils/pinyin';

// 从类型文件重新导出
export type { User, Role } from '@/types/models';

// 从工具函数重新导出
export { roleLabels, statusColorOptions } from '@/utils/statusUtils';

// 拼音工具函数
export const getPinyinInitials = getPinyinInitialsFromLib;

export function nameToUsername(name: string): string {
  return getFullPinyin(name);
}

// ============================================================
// 配置常量（非模拟数据，保留）
// ============================================================

// 运营状态类型
export type OperationStatus = "运营中" | "部分运营中" | "运营排期" | "运营暂停" | "驳回/异常" | "未运营";

export interface OperationStatusOption {
  value: string;
  label: string;
  color: string;
  colorKey: string;
  isSystem: boolean;
}

// 运营状态选项
export const operationStatusOptions: OperationStatusOption[] = [
  { value: "运营中", label: "运营中", color: "bg-success/20 text-success border-success/50", colorKey: "success", isSystem: true },
  { value: "部分运营中", label: "部分运营中", color: "bg-primary/20 text-primary border-primary/50", colorKey: "primary", isSystem: true },
  { value: "运营排期", label: "运营排期", color: "bg-blue-100 text-blue-700 border-blue-400", colorKey: "blue", isSystem: true },
  { value: "运营暂停", label: "运营暂停", color: "bg-warning/20 text-warning border-warning/50", colorKey: "warning", isSystem: true },
  { value: "驳回/异常", label: "驳回/异常", color: "bg-destructive/20 text-destructive border-destructive/50", colorKey: "destructive", isSystem: true },
  { value: "未运营", label: "未运营", color: "bg-muted text-muted-foreground border-border", colorKey: "muted", isSystem: true },
];

// 模块运营状态选项（模块级别）
export const moduleStatusOptions = [
  { value: "运营中", label: "运营中", color: "bg-success/10 text-success border-success/30" },
  { value: "试运营", label: "试运营", color: "bg-success/10 text-success border-success/30" },
  { value: "运营调试", label: "运营调试", color: "bg-success/10 text-success border-success/30" },
  { value: "期初排查", label: "期初排查", color: "bg-primary/10 text-primary border-primary/30" },
  { value: "实施交付", label: "实施交付", color: "bg-primary/10 text-primary border-primary/30" },
  { value: "已立项", label: "已立项", color: "bg-muted text-muted-foreground border-border" },
  { value: "暂停", label: "暂停", color: "bg-warning/10 text-warning border-warning/30" },
  { value: "挂起", label: "挂起", color: "bg-warning/10 text-warning border-warning/30" },
  { value: "运营回复-回复商务", label: "运营回复-回复商务", color: "bg-destructive/10 text-destructive border-destructive/30" },
  { value: "运营回复-回复实施", label: "运营回复-回复实施", color: "bg-destructive/10 text-destructive border-destructive/30" },
];

// 国家选项（海外）
export const countryOptions = [
  { value: "墨西哥", label: "墨西哥", type: "overseas" as const },
  { value: "美国", label: "美国", type: "overseas" as const },
  { value: "日本", label: "日本", type: "overseas" as const },
  { value: "韩国", label: "韩国", type: "overseas" as const },
  { value: "新加坡", label: "新加坡", type: "overseas" as const },
  { value: "德国", label: "德国", type: "overseas" as const },
  { value: "英国", label: "英国", type: "overseas" as const },
  { value: "澳大利亚", label: "澳大利亚", type: "overseas" as const },
];

// 省份选项
export const provinceOptions = [
  { value: "北京", label: "北京", type: "domestic" as const },
  { value: "上海", label: "上海", type: "domestic" as const },
  { value: "天津", label: "天津", type: "domestic" as const },
  { value: "重庆", label: "重庆", type: "domestic" as const },
  { value: "广东", label: "广东", type: "domestic" as const },
  { value: "浙江", label: "浙江", type: "domestic" as const },
  { value: "江苏", label: "江苏", type: "domestic" as const },
  { value: "山东", label: "山东", type: "domestic" as const },
  { value: "河南", label: "河南", type: "domestic" as const },
  { value: "四川", label: "四川", type: "domestic" as const },
  { value: "湖北", label: "湖北", type: "domestic" as const },
  { value: "湖南", label: "湖南", type: "domestic" as const },
  { value: "福建", label: "福建", type: "domestic" as const },
  { value: "安徽", label: "安徽", type: "domestic" as const },
  { value: "河北", label: "河北", type: "domestic" as const },
  { value: "陕西", label: "陕西", type: "domestic" as const },
  { value: "辽宁", label: "辽宁", type: "domestic" as const },
  { value: "江西", label: "江西", type: "domestic" as const },
  { value: "云南", label: "云南", type: "domestic" as const },
  { value: "广西", label: "广西", type: "domestic" as const },
  { value: "山西", label: "山西", type: "domestic" as const },
  { value: "贵州", label: "贵州", type: "domestic" as const },
  { value: "黑龙江", label: "黑龙江", type: "domestic" as const },
  { value: "吉林", label: "吉林", type: "domestic" as const },
  { value: "甘肃", label: "甘肃", type: "domestic" as const },
  { value: "内蒙古", label: "内蒙古", type: "domestic" as const },
  { value: "新疆", label: "新疆", type: "domestic" as const },
  { value: "海南", label: "海南", type: "domestic" as const },
  { value: "宁夏", label: "宁夏", type: "domestic" as const },
  { value: "青海", label: "青海", type: "domestic" as const },
  { value: "西藏", label: "西藏", type: "domestic" as const },
  { value: "香港", label: "香港", type: "domestic" as const },
  { value: "澳门", label: "澳门", type: "domestic" as const },
  { value: "台湾", label: "台湾", type: "domestic" as const },
];

// 区域选项
export const regionOptions = ["全国", "南区", "北区", "上海地区", "杭州地区"];

// 过滤省份选项（支持拼音首字母搜索）
export function filterProvinceOptions(search: string) {
  if (!search) return provinceOptions;
  const searchLower = search.toLowerCase();
  return provinceOptions.filter(opt => {
    const pinyin = getPinyinInitials(opt.label);
    return opt.label.includes(search) || pinyin.includes(searchLower);
  });
}

// 省份-区域映射表
export const provinceToRegionMap: Record<string, string> = {
  // 南区
  "湖南": "南区", "云南": "南区", "贵州": "南区", "四川": "南区", "西藏": "南区",
  "重庆": "南区", "广东": "南区", "广西": "南区", "香港": "南区", "台湾": "南区",
  "海南": "南区", "澳门": "南区",
  // 北区
  "山东": "北区", "陕西": "北区", "山西": "北区", "宁夏": "北区", "甘肃": "北区",
  "新疆": "北区", "青海": "北区", "天津": "北区", "河北": "北区", "内蒙古": "北区",
  // 上海地区
  "上海": "上海地区", "安徽": "上海地区", "江苏": "上海地区", "湖北": "上海地区",
  "河南": "上海地区", "北京": "上海地区", "辽宁": "上海地区", "吉林": "上海地区",
  "黑龙江": "上海地区",
  // 杭州地区
  "浙江": "杭州地区", "福建": "杭州地区", "江西": "杭州地区",
};

// 根据省份获取区域
export function getRegionByProvince(province: string): string | undefined {
  return provinceToRegionMap[province];
}

// ============================================================
// 旧版类型定义（用于迁移过渡）
// ============================================================

export interface Hospital {
  id: string;
  code: string;
  name: string;
  locationType: "domestic" | "overseas";
  country?: string;
  province: string;
  region: string;
  manager?: string;
  operationStatus?: OperationStatus;
  acceptanceStatus?: "accepted" | "pending";
  createdAt: string;
}

export interface ModuleDefinition {
  id: string;
  name: string;
  description?: string;
  linkedProjectCount: number;
  createdAt: string;
}

export type UserRole = "admin" | "manager" | "csm" | "faq_reviewer";

// ============================================================
// 以下为已废弃的模拟数据 - 请使用 API 替代
// ============================================================

/** @deprecated 请使用 useHospitals() hook 或 getHospitalsWithModules() 获取真实数据 */
export const mockHospitals: Hospital[] = [];

/** @deprecated 请使用 useModuleDefinitions() hook 获取真实数据 */
export const mockModuleDefinitions: ModuleDefinition[] = [];

/** @deprecated 请使用 useUsers() hook 获取真实数据 */
export const mockUsers: any[] = [];

/** @deprecated 请使用 useCurrentUser() hook 获取真实数据 */
export const currentUser: any = null;

/** @deprecated 请使用 createHospital() API */
export function generateHospitalCode(): string {
  console.warn('[DEPRECATED] generateHospitalCode: 后端会自动生成编号');
  return `RD-${Date.now()}`;
}

/** @deprecated 使用后端API验证 */
export function isHospitalDuplicate(_name: string): boolean {
  console.warn('[DEPRECATED] isHospitalDuplicate: 请使用后端API验证');
  return false;
}

/** @deprecated 使用后端API搜索 */
export function searchHospitals(hospitals: Hospital[], query: string): Hospital[] {
  if (!query.trim()) return hospitals;
  const lowerQuery = query.toLowerCase();
  return hospitals.filter(h => {
    const nameMatch = h.name.toLowerCase().includes(lowerQuery);
    const pinyinMatch = getPinyinInitials(h.name).includes(lowerQuery);
    return nameMatch || pinyinMatch;
  });
}

/** @deprecated 请使用 getModuleDefinitions() API */
export function getModuleNames(): string[] {
  console.warn('[DEPRECATED] getModuleNames: 请使用 getModuleDefinitions() API');
  return [];
}

/** @deprecated 请使用后端API过滤 */
export function getHospitalsByManager(_managerName: string): Hospital[] {
  console.warn('[DEPRECATED] getHospitalsByManager: 请使用后端API过滤');
  return [];
}

/** @deprecated 请使用后端API过滤 */
export function getHospitalsByRegion(_region: string): Hospital[] {
  console.warn('[DEPRECATED] getHospitalsByRegion: 请使用后端API过滤');
  return [];
}
