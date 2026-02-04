// 通用数据获取Hooks
// 提供简单易用的数据获取接口，自动处理加载状态和错误

import { useState, useEffect, useCallback } from 'react';
import * as dataService from '@/services/data';
import type {
  HospitalWithModules,
  Module,
  ModuleDefinition,
  Bug,
  FAQ,
  OperationLog,
  User,
  Region,
  Province,
} from '@/types/models';

// 通用的异步数据Hook
function useAsyncData<T>(
  fetchFn: () => Promise<T>,
  deps: any[] = []
): {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
} {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchFn();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : '获取数据失败');
    } finally {
      setLoading(false);
    }
  }, deps);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

// 医院列表Hook
export function useHospitals(params?: {
  region?: string;
  province?: string;
  health_level?: string;
  search?: string;
}) {
  return useAsyncData<HospitalWithModules[]>(
    () => dataService.getHospitalsWithModules(params),
    [params?.region, params?.province, params?.health_level, params?.search]
  );
}

// 单个医院Hook
export function useHospital(id: string | undefined) {
  return useAsyncData<HospitalWithModules | null>(
    async () => (id ? dataService.getHospitalById(id) : null),
    [id]
  );
}

// 模块定义Hook
export function useModuleDefinitions() {
  return useAsyncData<ModuleDefinition[]>(
    () => dataService.getModuleDefinitions(),
    []
  );
}

// 医院模块Hook
export function useHospitalModules(hospitalId: string | undefined) {
  return useAsyncData<Module[]>(
    async () => (hospitalId ? dataService.getModulesByHospital(hospitalId) : []),
    [hospitalId]
  );
}

// Bug列表Hook
export function useBugs(params?: {
  hospital_id?: string;
  module_id?: string;
  status?: string;
  priority?: string;
}) {
  return useAsyncData<Bug[]>(
    () => dataService.getBugs(params as any),
    [params?.hospital_id, params?.module_id, params?.status, params?.priority]
  );
}

// FAQ列表Hook
export function useFAQs(params?: {
  category?: string;
  status?: string;
  search?: string;
}) {
  return useAsyncData<FAQ[]>(
    () => dataService.getFAQs(params as any),
    [params?.category, params?.status, params?.search]
  );
}

// 运营日志Hook
export function useOperationLogs(hospitalId: string | undefined, limit = 50) {
  return useAsyncData<OperationLog[]>(
    async () => (hospitalId ? dataService.getOperationLogs(hospitalId, { limit }) : []),
    [hospitalId, limit]
  );
}

// 用户列表Hook
export function useUsers() {
  return useAsyncData<User[]>(() => dataService.getUsers(), []);
}

// 区域列表Hook
export function useRegions() {
  return useAsyncData<Region[]>(() => dataService.getRegions(), []);
}

// 省份列表Hook
export function useProvinces(params?: {
  type?: 'domestic' | 'overseas';
  region_id?: string;
}) {
  return useAsyncData<Province[]>(
    () => dataService.getProvinces(params),
    [params?.type, params?.region_id]
  );
}

// 区域名称列表Hook
export function useRegionNames() {
  return useAsyncData<string[]>(() => dataService.getRegionNames(), []);
}

// 省份-区域映射Hook
export function useProvinceToRegionMap() {
  return useAsyncData<Record<string, string>>(
    () => dataService.getProvinceToRegionMap(),
    []
  );
}
