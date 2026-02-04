// 运营状态 API 服务
import { apiClient } from '@/services/api';
import type { OperationStatusOption } from '../types';

/**
 * 运营状态API服务
 */
export const operationStatusApi = {
  /**
   * 获取所有运营状态
   */
  getAll: async (): Promise<OperationStatusOption[]> => {
    return apiClient.getOperationStatuses();
  },

  /**
   * 创建运营状态
   */
  create: async (data: { label: string; color: string; colorKey: string }): Promise<OperationStatusOption> => {
    return apiClient.createOperationStatus(data);
  },

  /**
   * 更新运营状态
   */
  update: async (id: string, data: { label?: string; color?: string; colorKey?: string }): Promise<OperationStatusOption> => {
    return apiClient.updateOperationStatus(id, data);
  },

  /**
   * 删除运营状态
   */
  delete: async (id: string): Promise<void> => {
    return apiClient.deleteOperationStatus(id);
  },
};

export default operationStatusApi;
