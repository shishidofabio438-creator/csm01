// 运营数据服务层
import { apiClient } from '@/services/api';
import type { OperationalData, TimeStatistics } from '@/types/models';

// 获取运营数据
export async function getOperationalData(params?: {
  hospital_id?: string;
  module_id?: string;
  start_date?: string;
  end_date?: string;
  limit?: number;
  offset?: number;
}): Promise<OperationalData[]> {
  try {
    const response = await apiClient.getOperationalData(params);
    return (response.data || []).map(normalizeOperationalData);
  } catch (error) {
    console.error('Failed to fetch operational data:', error);
    throw error;
  }
}

// 创建或更新运营数据
export async function saveOperationalData(data: {
  module_id: string;
  hospital_id: string;
  date: string;
  yesterday_usage: number;
  last_week_usage: number;
}): Promise<OperationalData> {
  const result = await apiClient.createOperationalData(data);
  return normalizeOperationalData(result);
}

// 批量导入运营数据
export async function batchImportOperationalData(
  data: Array<{
    module_id: string;
    hospital_id: string;
    date: string;
    yesterday_usage: number;
    last_week_usage: number;
  }>
): Promise<void> {
  await apiClient.batchImportOperationalData(data);
}

// 获取时间统计数据
export async function getTimeStatistics(params?: {
  hospital_id?: string;
  module_id?: string;
  year?: number;
  week_number?: number;
  limit?: number;
  offset?: number;
}): Promise<TimeStatistics[]> {
  try {
    const response = await apiClient.getTimeStatistics(params);
    return (response.data || []).map(normalizeTimeStatistics);
  } catch (error) {
    console.error('Failed to fetch time statistics:', error);
    throw error;
  }
}

// 创建时间统计
export async function saveTimeStatistics(data: {
  hospital_id: string;
  module_id?: string;
  year: number;
  week_number: number;
  time_spent_hours: number;
  description?: string;
}): Promise<TimeStatistics> {
  const result = await apiClient.createTimeStatistics(data);
  return normalizeTimeStatistics(result);
}

// 批量导入时间统计
export async function batchImportTimeStatistics(
  data: Array<{
    hospital_id: string;
    module_id?: string;
    year: number;
    week_number: number;
    time_spent_hours: number;
    description?: string;
  }>
): Promise<void> {
  await apiClient.batchImportTimeStatistics(data);
}

// 标准化运营数据
function normalizeOperationalData(data: any): OperationalData {
  return {
    id: data.id,
    module_id: data.module_id || data.moduleId,
    hospital_id: data.hospital_id || data.hospitalId,
    date: data.date,
    yesterday_usage: data.yesterday_usage || data.yesterdayUsage || 0,
    last_week_usage: data.last_week_usage || data.lastWeekUsage || 0,
    created_at: data.created_at || data.createdAt,
    updated_at: data.updated_at || data.updatedAt,
  };
}

// 标准化时间统计
function normalizeTimeStatistics(data: any): TimeStatistics {
  return {
    id: data.id,
    hospital_id: data.hospital_id || data.hospitalId,
    module_id: data.module_id || data.moduleId,
    year: data.year,
    week_number: data.week_number || data.weekNumber,
    time_spent_hours: data.time_spent_hours || data.timeSpentHours || 0,
    description: data.description,
    created_at: data.created_at || data.createdAt,
    updated_at: data.updated_at || data.updatedAt,
  };
}
