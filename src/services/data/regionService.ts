// 区域和省份数据服务层
import { apiClient } from '@/services/api';
import type { Region, Province } from '@/types/models';

// 缓存
let regionsCache: Region[] | null = null;
let provincesCache: Province[] | null = null;
let provinceToRegionMapCache: Record<string, string> | null = null;
let cacheTimestamp: number = 0;
const CACHE_DURATION = 30 * 60 * 1000; // 30分钟缓存（区域数据变化不频繁）

// 清除缓存
export function clearRegionCache() {
  regionsCache = null;
  provincesCache = null;
  provinceToRegionMapCache = null;
  cacheTimestamp = 0;
}

// 获取所有区域
export async function getRegions(useCache = true): Promise<Region[]> {
  if (useCache && regionsCache && Date.now() - cacheTimestamp < CACHE_DURATION) {
    return regionsCache;
  }

  try {
    const regions = await apiClient.getRegions();
    regionsCache = regions.map(normalizeRegion);
    cacheTimestamp = Date.now();
    return regionsCache;
  } catch (error) {
    console.error('Failed to fetch regions:', error);
    throw error;
  }
}

// 获取区域名称列表
export async function getRegionNames(): Promise<string[]> {
  const regions = await getRegions();
  return ['全国', ...regions.map(r => r.name)];
}

// 获取所有省份
export async function getProvinces(params?: {
  type?: 'domestic' | 'overseas';
  region_id?: string;
}): Promise<Province[]> {
  const useCache = !params || Object.keys(params).length === 0;

  if (useCache && provincesCache && Date.now() - cacheTimestamp < CACHE_DURATION) {
    return provincesCache;
  }

  try {
    const provinces = await apiClient.getProvinces(params);
    const normalized = provinces.map(normalizeProvince);

    if (useCache) {
      provincesCache = normalized;
      cacheTimestamp = Date.now();
    }

    return normalized;
  } catch (error) {
    console.error('Failed to fetch provinces:', error);
    throw error;
  }
}

// 获取省份-区域映射
export async function getProvinceToRegionMap(): Promise<Record<string, string>> {
  if (provinceToRegionMapCache && Date.now() - cacheTimestamp < CACHE_DURATION) {
    return provinceToRegionMapCache;
  }

  try {
    const response = await apiClient.getProvinceMapping();
    provinceToRegionMapCache = response.mapping || {};
    return provinceToRegionMapCache;
  } catch (error) {
    console.error('Failed to fetch province mapping:', error);
    // 返回空映射而不是抛出错误
    return {};
  }
}

// 根据省份获取区域
export async function getRegionByProvince(province: string): Promise<string | undefined> {
  const mapping = await getProvinceToRegionMap();
  return mapping[province];
}

// 创建区域
export async function createRegion(data: {
  name: string;
  description?: string;
  sort_order?: number;
}): Promise<Region> {
  const result = await apiClient.createRegion(data);
  clearRegionCache();
  return normalizeRegion(result);
}

// 更新区域
export async function updateRegion(
  id: string,
  data: Partial<Region>
): Promise<Region> {
  const result = await apiClient.updateRegion(id, data);
  clearRegionCache();
  return normalizeRegion(result);
}

// 删除区域
export async function deleteRegion(id: string): Promise<void> {
  await apiClient.deleteRegion(id);
  clearRegionCache();
}

// 创建省份
export async function createProvince(data: {
  name: string;
  pinyin?: string;
  type?: 'domestic' | 'overseas';
  region_id?: string;
  sort_order?: number;
}): Promise<Province> {
  const result = await apiClient.createProvince(data);
  clearRegionCache();
  return normalizeProvince(result);
}

// 更新省份
export async function updateProvince(
  id: string,
  data: Partial<Province>
): Promise<Province> {
  const result = await apiClient.updateProvince(id, data);
  clearRegionCache();
  return normalizeProvince(result);
}

// 删除省份
export async function deleteProvince(id: string): Promise<void> {
  await apiClient.deleteProvince(id);
  clearRegionCache();
}

// 标准化区域数据
function normalizeRegion(data: any): Region {
  return {
    id: data.id,
    name: data.name,
    description: data.description,
    sort_order: data.sort_order || data.sortOrder || 0,
    is_active: data.is_active ?? data.isActive ?? true,
    provinces: data.provinces?.map(normalizeProvince),
    created_at: data.created_at || data.createdAt,
    updated_at: data.updated_at || data.updatedAt,
  };
}

// 标准化省份数据
function normalizeProvince(data: any): Province {
  return {
    id: data.id,
    name: data.name,
    pinyin: data.pinyin,
    type: data.type || 'domestic',
    region_id: data.region_id || data.regionId,
    region: data.region ? normalizeRegion(data.region) : undefined,
    sort_order: data.sort_order || data.sortOrder || 0,
    is_active: data.is_active ?? data.isActive ?? true,
    created_at: data.created_at || data.createdAt,
    updated_at: data.updated_at || data.updatedAt,
  };
}
