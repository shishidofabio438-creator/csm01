// Dashboard数据获取Hook
import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '@/services/api';
import { calculateFunnelData } from '@/utils/statusUtils';
import type { Module, HospitalWithModules } from '@/types/models';

interface DashboardStats {
  totalHospitals: number;
  verifiedHospitals: number;
  totalModules: number;
  newHospitalsThisWeek: number;
  newModulesThisWeek: number;
}

interface FunnelData {
  运营中: number;
  运营排期: number;
  运营暂停: number;
  '驳回/异常': number;
  未运营: number;
}

interface UseDashboardReturn {
  stats: DashboardStats;
  funnelData: FunnelData;
  hospitals: HospitalWithModules[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useDashboard(): UseDashboardReturn {
  const [stats, setStats] = useState<DashboardStats>({
    totalHospitals: 0,
    verifiedHospitals: 0,
    totalModules: 0,
    newHospitalsThisWeek: 0,
    newModulesThisWeek: 0,
  });
  const [funnelData, setFunnelData] = useState<FunnelData>({
    运营中: 0,
    运营排期: 0,
    运营暂停: 0,
    '驳回/异常': 0,
    未运营: 0,
  });
  const [hospitals, setHospitals] = useState<HospitalWithModules[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // 获取医院和模块数据
      const hospitalsResponse = await apiClient.getHospitalsWithModules({ limit: 1000 });
      const hospitalsData = hospitalsResponse.data || [];
      setHospitals(hospitalsData);

      // 计算统计数据
      const allModules: Module[] = hospitalsData.flatMap((h: any) =>
        (h.modules || []).map((m: any) => ({
          id: m.id,
          hospital_id: h.id,
          name: m.name,
          status: m.status,
          reject_reason: m.reject_reason,
          start_date: m.start_date,
          acceptance_status: m.acceptance_status || 'not_started',
          created_at: m.created_at,
          updated_at: m.updated_at,
        }))
      );

      const verifiedHospitals = hospitalsData.filter((h: any) =>
        (h.modules || []).some((m: any) => ['运营中', '试运营'].includes(m.status))
      ).length;

      // 计算本周新增
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      const newHospitalsThisWeek = hospitalsData.filter((h: any) =>
        new Date(h.created_at) >= oneWeekAgo
      ).length;

      const newModulesThisWeek = allModules.filter((m: Module) =>
        new Date(m.created_at) >= oneWeekAgo
      ).length;

      setStats({
        totalHospitals: hospitalsData.length,
        verifiedHospitals,
        totalModules: allModules.length,
        newHospitalsThisWeek,
        newModulesThisWeek,
      });

      // 计算漏斗数据
      setFunnelData(calculateFunnelData(allModules));
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
      setError('获取数据失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    stats,
    funnelData,
    hospitals,
    loading,
    error,
    refetch: fetchData,
  };
}
