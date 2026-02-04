// 医院数据服务层
// 提供统一的医院数据获取接口，支持从API获取真实数据

import { apiClient } from '@/services/api';
import type { Hospital, Module, HospitalWithModules } from '@/types/models';
import type { HospitalQueryParams } from '@/types/api';

// 医院数据缓存
let hospitalsCache: HospitalWithModules[] | null = null;
let cacheTimestamp: number = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5分钟缓存

// 清除缓存
export function clearHospitalsCache() {
  hospitalsCache = null;
  cacheTimestamp = 0;
}

// 获取所有医院（带模块信息）
export async function getHospitalsWithModules(
  params?: HospitalQueryParams,
  useCache = true
): Promise<HospitalWithModules[]> {
  // 检查缓存
  if (useCache && hospitalsCache && Date.now() - cacheTimestamp < CACHE_DURATION) {
    // 如果有筛选参数，在缓存数据上进行筛选
    if (params) {
      return filterHospitals(hospitalsCache, params);
    }
    return hospitalsCache;
  }

  try {
    const response = await apiClient.getHospitalsWithModules({ ...params, limit: 1000 });
    const hospitals = (response.data || []).map(normalizeHospital);

    // 更新缓存（仅当没有筛选参数时）
    if (!params || Object.keys(params).length === 0) {
      hospitalsCache = hospitals;
      cacheTimestamp = Date.now();
    }

    return hospitals;
  } catch (error) {
    console.error('Failed to fetch hospitals:', error);
    throw error;
  }
}

// 获取单个医院详情
export async function getHospitalById(id: string): Promise<HospitalWithModules | null> {
  // 先检查缓存
  if (hospitalsCache) {
    const cached = hospitalsCache.find(h => h.id === id);
    if (cached) return cached;
  }

  try {
    const hospital = await apiClient.getHospitalById(id);
    const modulesResponse = await apiClient.getModulesByHospital(id);

    return normalizeHospital({
      ...hospital,
      modules: modulesResponse.data || [],
    });
  } catch (error) {
    console.error('Failed to fetch hospital:', error);
    return null;
  }
}

// 标准化医院数据格式（兼容前端现有代码）
function normalizeHospital(data: any): HospitalWithModules {
  const modules: Module[] = (data.modules || []).map((m: any) => ({
    id: m.id,
    hospital_id: data.id,
    name: m.name,
    status: m.status,
    reject_reason: m.reject_reason || m.rejectReason,
    start_date: m.start_date || m.startDate,
    acceptance_status: m.acceptance_status || m.acceptanceStatus || 'not_started',
    created_at: m.created_at || m.createdAt,
    updated_at: m.updated_at || m.updatedAt,
  }));

  return {
    id: data.id,
    name: data.name || data.hospitalName,
    province: data.province,
    region: data.region,
    manager_id: data.manager_id || data.manager?.id,
    manager: data.manager,
    health_level: data.health_level || data.healthLevel || 'green',
    operation_status_id: data.operation_status_id,
    operation_status: data.operation_status,
    modules,
    created_at: data.created_at || data.createdAt,
    updated_at: data.updated_at || data.updatedAt,
    aggregated_status: data.aggregated_status || '未运营',
    module_count: modules.length,
    operating_module_count: modules.filter(m =>
      ['运营中', '试运营', '运营调试'].includes(m.status)
    ).length,
  };
}

// 在缓存数据上进行筛选
function filterHospitals(
  hospitals: HospitalWithModules[],
  params: HospitalQueryParams
): HospitalWithModules[] {
  return hospitals.filter(h => {
    if (params.region && params.region !== '全国' && h.region !== params.region) {
      return false;
    }
    if (params.province && h.province !== params.province) {
      return false;
    }
    if (params.health_level && h.health_level !== params.health_level) {
      return false;
    }
    if (params.search) {
      const searchLower = params.search.toLowerCase();
      if (!h.name.toLowerCase().includes(searchLower)) {
        return false;
      }
    }
    if (params.manager_id && h.manager_id !== params.manager_id) {
      return false;
    }
    return true;
  });
}

// 创建医院
export async function createHospital(data: {
  name: string;
  province: string;
  region: string;
  manager_id?: string;
}): Promise<Hospital> {
  const result = await apiClient.createHospital(data);
  clearHospitalsCache();
  return result;
}

// 更新医院
export async function updateHospital(
  id: string,
  data: Partial<Hospital>
): Promise<Hospital> {
  const result = await apiClient.updateHospital(id, data);
  clearHospitalsCache();
  return result;
}

// 删除医院
export async function deleteHospital(id: string): Promise<void> {
  await apiClient.deleteHospital(id);
  clearHospitalsCache();
}
