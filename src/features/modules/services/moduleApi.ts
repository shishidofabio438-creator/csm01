// 模块定义 API 服务
import { apiClient } from '@/services/api';
import type { ModuleDefinition, HospitalModule } from '../types';

/**
 * 模块定义API服务
 */
export const moduleDefinitionApi = {
  /**
   * 获取所有模块定义
   */
  getAll: async (): Promise<ModuleDefinition[]> => {
    return apiClient.getModuleDefinitions();
  },

  /**
   * 创建模块定义
   */
  create: async (data: { name: string; description?: string }): Promise<ModuleDefinition> => {
    return apiClient.createModuleDefinition(data);
  },

  /**
   * 更新模块定义
   */
  update: async (id: string, data: { name?: string; description?: string }): Promise<ModuleDefinition> => {
    return apiClient.updateModuleDefinition(id, data);
  },

  /**
   * 删除模块定义
   */
  delete: async (id: string): Promise<void> => {
    return apiClient.deleteModuleDefinition(id);
  },

  /**
   * 获取模块关联的医院
   */
  getHospitals: async (id: string): Promise<any[]> => {
    return apiClient.getModuleHospitals(id);
  },
};

/**
 * 医院模块关联API服务
 */
export const hospitalModuleApi = {
  /**
   * 获取医院的模块列表
   */
  getByHospital: async (hospitalId: string, params?: any): Promise<HospitalModule[]> => {
    const response = await apiClient.getModulesByHospital(hospitalId, params);
    return response.data || [];
  },

  /**
   * 创建医院模块关联
   */
  create: async (data: { name: string; description?: string; hospitalId?: string }): Promise<HospitalModule> => {
    return apiClient.createModule(data);
  },

  /**
   * 更新医院模块关联
   */
  update: async (id: string, data: { name?: string; description?: string; hospitalId?: string }): Promise<HospitalModule> => {
    return apiClient.updateModule(id, data);
  },

  /**
   * 删除医院模块关联
   */
  delete: async (id: string): Promise<void> => {
    return apiClient.deleteModule(id);
  },
};

export default moduleDefinitionApi;
