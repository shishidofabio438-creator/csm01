// 医院模块 API 服务
// 封装所有医院相关的API调用

import { apiClient } from '@/services/api';
import type { Hospital, HospitalQueryParams, HospitalStats, CreateHospitalData, UpdateHospitalData } from '../types';

// API响应类型
interface PaginatedResponse<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

/**
 * 医院API服务
 */
export const hospitalApi = {
  /**
   * 获取医院列表
   */
  getAll: async (params?: HospitalQueryParams): Promise<PaginatedResponse<Hospital>> => {
    return apiClient.getHospitals(params);
  },

  /**
   * 根据ID获取医院详情
   */
  getById: async (id: string): Promise<Hospital> => {
    return apiClient.getHospitalById(id);
  },

  /**
   * 创建医院
   */
  create: async (data: {
    name: string;
    province: string;
    region: string;
  }): Promise<Hospital> => {
    return apiClient.createHospital(data);
  },

  /**
   * 更新医院
   */
  update: async (id: string, data: {
    name?: string;
    province?: string;
    region?: string;
  }): Promise<Hospital> => {
    return apiClient.updateHospital(id, data);
  },

  /**
   * 删除医院
   */
  delete: async (id: string): Promise<void> => {
    return apiClient.deleteHospital(id);
  },

  /**
   * 获取医院统计数据
   */
  getStats: async (): Promise<HospitalStats> => {
    return apiClient.getHospitalStats();
  },
};

export default hospitalApi;
