// 医院模块工具函数

import type { Hospital, HospitalDisplay } from '../types';
import { getFullPinyin, getPinyinInitials } from '@/utils/pinyin';

// 重新导出拼音函数供其他模块使用
export { getFullPinyin, getPinyinInitials };

// 国家选项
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
export const regionOptions = [
  "全国",
  "南区",
  "北区",
  "上海地区",
  "杭州地区",
];

// 省份-区域映射表
export const provinceToRegionMap: Record<string, string> = {
  // 南区
  "湖南": "南区",
  "云南": "南区",
  "贵州": "南区",
  "四川": "南区",
  "西藏": "南区",
  "重庆": "南区",
  "广东": "南区",
  "广西": "南区",
  "香港": "南区",
  "台湾": "南区",
  "海南": "南区",
  "澳门": "南区",
  // 北区
  "山东": "北区",
  "陕西": "北区",
  "山西": "北区",
  "宁夏": "北区",
  "甘肃": "北区",
  "新疆": "北区",
  "青海": "北区",
  "天津": "北区",
  "河北": "北区",
  "内蒙古": "北区",
  // 上海地区
  "上海": "上海地区",
  "安徽": "上海地区",
  "江苏": "上海地区",
  "湖北": "上海地区",
  "河南": "上海地区",
  "北京": "上海地区",
  "辽宁": "上海地区",
  "吉林": "上海地区",
  "黑龙江": "上海地区",
  // 杭州地区
  "浙江": "杭州地区",
  "福建": "杭州地区",
  "江西": "杭州地区",
};

/**
 * 过滤省份选项（支持拼音首字母搜索）
 */
export function filterProvinceOptions(search: string) {
  if (!search) return provinceOptions;
  const searchLower = search.toLowerCase();
  return provinceOptions.filter(opt => {
    const pinyin = getPinyinInitials(opt.label);
    return opt.label.includes(search) || pinyin.includes(searchLower);
  });
}

/**
 * 根据省份获取区域
 */
export function getRegionByProvince(province: string): string | undefined {
  return provinceToRegionMap[province];
}

/**
 * 搜索医院（支持名称、完整拼音和拼音首字母）
 */
export function searchHospitals(hospitals: (Hospital | HospitalDisplay)[], query: string): (Hospital | HospitalDisplay)[] {
  if (!query.trim()) return hospitals;

  const lowerQuery = query.toLowerCase();
  return hospitals.filter(h => {
    const nameMatch = h.name.toLowerCase().includes(lowerQuery);
    const fullPinyinMatch = getFullPinyin(h.name).toLowerCase().includes(lowerQuery);
    const initialsMatch = getPinyinInitials(h.name).toLowerCase().includes(lowerQuery);
    return nameMatch || fullPinyinMatch || initialsMatch;
  });
}

// 医院编号计数器
let hospitalCodeCounter = 13; // 初始值基于现有数据

/**
 * 生成医院编号
 */
export function generateHospitalCode(): string {
  hospitalCodeCounter++;
  return `RD-${String(hospitalCodeCounter).padStart(3, "0")}`;
}

/**
 * 重置医院编号计数器
 */
export function resetHospitalCodeCounter(count: number): void {
  hospitalCodeCounter = count;
}

/**
 * 检查医院是否重复
 */
export function isHospitalDuplicate(hospitals: (Hospital | HospitalDisplay)[], name: string, excludeId?: string): boolean {
  return hospitals.some(h =>
    h.name.toLowerCase() === name.toLowerCase() &&
    (!excludeId || h.id !== excludeId)
  );
}

/**
 * 获取CSM管理的医院列表
 */
export function getHospitalsByManager(hospitals: (Hospital | HospitalDisplay)[], managerName: string): (Hospital | HospitalDisplay)[] {
  return hospitals.filter(h => h.manager?.name === managerName);
}

/**
 * 获取区域内的医院列表
 */
export function getHospitalsByRegion(hospitals: (Hospital | HospitalDisplay)[], region: string): (Hospital | HospitalDisplay)[] {
  return hospitals.filter(h => h.region === region);
}
