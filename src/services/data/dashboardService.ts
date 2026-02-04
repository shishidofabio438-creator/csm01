// 仪表板数据服务层
import { apiClient } from '@/services/api';
import type { DashboardStats, TrendDataPoint } from '@/types/models';

// 获取仪表板统计数据
export async function getDashboardStats(): Promise<DashboardStats> {
  try {
    const stats = await apiClient.getDashboardStats();
    return normalizeDashboardStats(stats);
  } catch (error) {
    console.error('Failed to fetch dashboard stats:', error);
    throw error;
  }
}

// 获取运营数据趋势
export async function getOperationalDataTrends(days = 30): Promise<TrendDataPoint[]> {
  try {
    const data = await apiClient.getOperationalDataTrends(days);
    return data || [];
  } catch (error) {
    console.error('Failed to fetch operational data trends:', error);
    throw error;
  }
}

// 获取模块趋势数据
export async function getModuleTrends(
  moduleName: string,
  days = 30
): Promise<{ data: TrendDataPoint[]; hospitals: string[] }> {
  try {
    const result = await apiClient.getModuleTrends(moduleName, days);
    return {
      data: result.data || [],
      hospitals: result.hospitals || [],
    };
  } catch (error) {
    console.error('Failed to fetch module trends:', error);
    throw error;
  }
}

// 获取Bug统计
export async function getBugStats(): Promise<{
  total: number;
  open: number;
  in_progress: number;
  resolved: number;
  closed: number;
  by_priority: Record<string, number>;
}> {
  try {
    const stats = await apiClient.getBugStats();
    return stats || {
      total: 0,
      open: 0,
      in_progress: 0,
      resolved: 0,
      closed: 0,
      by_priority: {},
    };
  } catch (error) {
    console.error('Failed to fetch bug stats:', error);
    throw error;
  }
}

// 获取最近活动
export async function getRecentActivity(limit = 10): Promise<any[]> {
  try {
    const activity = await apiClient.getRecentActivity(limit);
    return activity || [];
  } catch (error) {
    console.error('Failed to fetch recent activity:', error);
    throw error;
  }
}

// 标准化仪表板统计数据
function normalizeDashboardStats(data: any): DashboardStats {
  return {
    total_hospitals: data.total_hospitals || data.totalHospitals || 0,
    operating_hospitals: data.operating_hospitals || data.operatingHospitals || 0,
    total_modules: data.total_modules || data.totalModules || 0,
    operating_modules: data.operating_modules || data.operatingModules || 0,
    total_bugs: data.total_bugs || data.totalBugs || 0,
    open_bugs: data.open_bugs || data.openBugs || 0,
    health_distribution: data.health_distribution || data.healthDistribution || {
      green: 0,
      yellow: 0,
      red: 0,
    },
    status_distribution: data.status_distribution || data.statusDistribution || {},
  };
}
