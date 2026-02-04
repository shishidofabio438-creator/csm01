// 运营日志数据服务层
import { apiClient } from '@/services/api';
import type { OperationLog } from '@/types/models';

// 获取医院的运营日志
export async function getOperationLogs(
  hospitalId: string,
  params?: {
    limit?: number;
    offset?: number;
  }
): Promise<OperationLog[]> {
  try {
    const response = await apiClient.getOperationLogs(hospitalId, params);
    return (response.data || []).map(normalizeLog);
  } catch (error) {
    console.error('Failed to fetch operation logs:', error);
    throw error;
  }
}

// 获取最近的运营日志
export async function getRecentLogs(
  hospitalId: string,
  limit = 10
): Promise<OperationLog[]> {
  return getOperationLogs(hospitalId, { limit });
}

// 创建运营日志
export async function createOperationLog(
  hospitalId: string,
  data: {
    date: string;
    content: string;
  }
): Promise<OperationLog> {
  const result = await apiClient.createOperationLog(hospitalId, data);
  return normalizeLog(result);
}

// 标准化日志数据
function normalizeLog(data: any): OperationLog {
  return {
    id: data.id,
    hospital_id: data.hospital_id || data.hospitalId,
    date: data.date,
    content: data.content,
    operator_id: data.operator_id || data.operatorId,
    operator: data.operator,
    created_at: data.created_at || data.createdAt,
  };
}
