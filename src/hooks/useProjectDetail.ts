// 项目详情数据获取Hook
import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '@/services/api';
import type { Hospital, Module, Bug, OperationLog } from '@/types/models';

interface ProjectDetailData {
  hospital: Hospital | null;
  modules: Module[];
  bugs: Bug[];
  logs: OperationLog[];
  loading: boolean;
  error: string | null;
}

interface UseProjectDetailReturn extends ProjectDetailData {
  refetch: () => Promise<void>;
  addLog: (content: string, moduleName?: string) => Promise<void>;
  addBug: (data: { title: string; module_id?: string; priority: 'high' | 'medium' | 'low' }) => Promise<void>;
}

export function useProjectDetail(hospitalId: string | undefined): UseProjectDetailReturn {
  const [data, setData] = useState<ProjectDetailData>({
    hospital: null,
    modules: [],
    bugs: [],
    logs: [],
    loading: true,
    error: null,
  });

  const fetchData = useCallback(async () => {
    if (!hospitalId) {
      setData(prev => ({ ...prev, loading: false, error: '无效的医院ID' }));
      return;
    }

    try {
      setData(prev => ({ ...prev, loading: true, error: null }));

      // 并行获取所有数据
      const [hospitalRes, modulesRes, bugsRes, logsRes] = await Promise.all([
        apiClient.getHospitalById(hospitalId),
        apiClient.getModulesByHospital(hospitalId),
        apiClient.getBugs({ hospital_id: hospitalId }),
        apiClient.getOperationLogs(hospitalId, { limit: 50 }),
      ]);

      setData({
        hospital: hospitalRes,
        modules: modulesRes.data || [],
        bugs: bugsRes.data || [],
        logs: logsRes.data || [],
        loading: false,
        error: null,
      });
    } catch (error) {
      console.error('Failed to fetch project detail:', error);
      setData(prev => ({
        ...prev,
        loading: false,
        error: '获取项目详情失败',
      }));
    }
  }, [hospitalId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const addLog = useCallback(async (content: string, moduleName?: string) => {
    if (!hospitalId) return;

    try {
      await apiClient.createOperationLog(hospitalId, {
        date: new Date().toISOString().split('T')[0],
        content,
      });
      // 重新获取日志列表
      const logsRes = await apiClient.getOperationLogs(hospitalId, { limit: 50 });
      setData(prev => ({ ...prev, logs: logsRes.data || [] }));
    } catch (error) {
      console.error('Failed to add log:', error);
      throw error;
    }
  }, [hospitalId]);

  const addBug = useCallback(async (bugData: { title: string; module_id?: string; priority: 'high' | 'medium' | 'low' }) => {
    if (!hospitalId) return;

    try {
      await apiClient.createBug({
        hospital_id: hospitalId,
        ...bugData,
        status: 'open',
      });
      // 重新获取Bug列表
      const bugsRes = await apiClient.getBugs({ hospital_id: hospitalId });
      setData(prev => ({ ...prev, bugs: bugsRes.data || [] }));
    } catch (error) {
      console.error('Failed to add bug:', error);
      throw error;
    }
  }, [hospitalId]);

  return {
    ...data,
    refetch: fetchData,
    addLog,
    addBug,
  };
}
