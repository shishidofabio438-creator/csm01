// 模块数据服务层
import { apiClient } from '@/services/api';
import type { Module, ModuleDefinition } from '@/types/models';

// 模块定义缓存
let moduleDefinitionsCache: ModuleDefinition[] | null = null;
let cacheTimestamp: number = 0;
const CACHE_DURATION = 10 * 60 * 1000; // 10分钟缓存

// 清除缓存
export function clearModuleCache() {
  moduleDefinitionsCache = null;
  cacheTimestamp = 0;
}

// 获取所有模块定义
export async function getModuleDefinitions(useCache = true): Promise<ModuleDefinition[]> {
  if (useCache && moduleDefinitionsCache && Date.now() - cacheTimestamp < CACHE_DURATION) {
    return moduleDefinitionsCache;
  }

  try {
    const modules = await apiClient.getModuleDefinitions();
    moduleDefinitionsCache = modules.map(normalizeModuleDefinition);
    cacheTimestamp = Date.now();
    return moduleDefinitionsCache;
  } catch (error) {
    console.error('Failed to fetch module definitions:', error);
    throw error;
  }
}

// 获取模块名称列表
export async function getModuleNames(): Promise<string[]> {
  const definitions = await getModuleDefinitions();
  return definitions.map(d => d.name);
}

// 获取医院的模块列表
export async function getModulesByHospital(hospitalId: string): Promise<Module[]> {
  try {
    const response = await apiClient.getModulesByHospital(hospitalId);
    return (response.data || []).map(normalizeModule);
  } catch (error) {
    console.error('Failed to fetch modules:', error);
    throw error;
  }
}

// 创建模块
export async function createModule(data: {
  hospital_id: string;
  name: string;
  status: string;
  start_date: string;
  reject_reason?: string;
  acceptance_status?: string;
}): Promise<Module> {
  const result = await apiClient.createModule(data);
  return normalizeModule(result);
}

// 更新模块
export async function updateModule(
  id: string,
  data: Partial<Module>
): Promise<Module> {
  const result = await apiClient.updateModule(id, data);
  return normalizeModule(result);
}

// 删除模块
export async function deleteModule(id: string): Promise<void> {
  await apiClient.deleteModule(id);
}

// 标准化模块数据
function normalizeModule(data: any): Module {
  return {
    id: data.id,
    hospital_id: data.hospital_id || data.hospitalId,
    name: data.name,
    status: data.status,
    reject_reason: data.reject_reason || data.rejectReason,
    start_date: data.start_date || data.startDate,
    acceptance_status: data.acceptance_status || data.acceptanceStatus || 'not_started',
    created_at: data.created_at || data.createdAt,
    updated_at: data.updated_at || data.updatedAt,
  };
}

// 标准化模块定义
function normalizeModuleDefinition(data: any): ModuleDefinition {
  return {
    id: data.id,
    name: data.name,
    description: data.description,
    linked_project_count: data.linked_project_count || data.linkedProjectCount || 0,
    created_at: data.created_at || data.createdAt,
    updated_at: data.updated_at || data.updatedAt,
  };
}
