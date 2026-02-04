// 医院管理 Hook
import { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import { hospitalApi } from '../services/hospitalApi';
import {
  generateHospitalCode,
  isHospitalDuplicate,
  searchHospitals,
} from '../utils';
import type { Hospital, CreateHospitalData, UpdateHospitalData } from '../types';

export interface UseHospitalsReturn {
  hospitals: Hospital[];
  filteredHospitals: Hospital[];
  loading: boolean;
  error: string | null;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  refresh: () => Promise<void>;
  createHospital: (data: CreateHospitalData) => Promise<Hospital | null>;
  updateHospital: (id: string, data: UpdateHospitalData) => Promise<Hospital | null>;
  deleteHospital: (id: string) => Promise<boolean>;
  checkDuplicate: (name: string, excludeId?: string) => boolean;
}

export function useHospitals(): UseHospitalsReturn {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // 搜索过滤医院
  const filteredHospitals = useMemo(() => {
    return searchHospitals(hospitals, searchTerm);
  }, [hospitals, searchTerm]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await hospitalApi.getAll();
      if (response.data && response.data.length > 0) {
        setHospitals(response.data);
      }
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || '获取医院列表失败';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const checkDuplicate = useCallback((name: string, excludeId?: string): boolean => {
    return isHospitalDuplicate(hospitals, name, excludeId);
  }, [hospitals]);

  const createHospital = useCallback(async (data: CreateHospitalData): Promise<Hospital | null> => {
    const hospitalData = {
      name: data.name,
      province: data.locationType === 'overseas' ? data.country! : data.province,
      region: data.region,
    };

    try {
      const response = await hospitalApi.create(hospitalData);
      const createdHospital = (response as any).data || response;

      const newHospital: Hospital = {
        id: createdHospital.id || `h${Date.now()}`,
        code: createdHospital.code || generateHospitalCode(),
        name: data.name,
        locationType: data.locationType,
        country: data.locationType === 'overseas' ? data.country : undefined,
        province: data.locationType === 'overseas' ? data.country! : data.province,
        region: data.region,
        manager: data.manager || undefined,
        operationStatus: '排期中',
        createdAt: new Date().toISOString().split('T')[0],
      };

      setHospitals(prev => [...prev, newHospital]);
      toast.success(`医院 "${data.name}" 已添加，编号: ${newHospital.code}`);
      return newHospital;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || '添加医院失败';
      toast.error(errorMsg);
      return null;
    }
  }, []);

  const updateHospital = useCallback(async (id: string, data: UpdateHospitalData): Promise<Hospital | null> => {
    const hospitalData = {
      name: data.name,
      province: data.locationType === 'overseas' ? data.country : data.province,
      region: data.region,
    };

    try {
      await hospitalApi.update(id, hospitalData);

      let updatedHospital: Hospital | null = null;
      setHospitals(prev => prev.map(h => {
        if (h.id === id) {
          updatedHospital = {
            ...h,
            name: data.name || h.name,
            locationType: data.locationType || h.locationType,
            country: data.locationType === 'overseas' ? data.country : undefined,
            province: data.locationType === 'overseas' ? data.country! : (data.province || h.province),
            region: data.region || h.region,
            manager: data.manager,
          };
          return updatedHospital;
        }
        return h;
      }));

      toast.success(`医院 "${data.name}" 已更新`);
      return updatedHospital;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || '更新医院失败';
      toast.error(errorMsg);
      return null;
    }
  }, []);

  const deleteHospital = useCallback(async (id: string): Promise<boolean> => {
    const hospital = hospitals.find(h => h.id === id);
    try {
      await hospitalApi.delete(id);
      setHospitals(prev => prev.filter(h => h.id !== id));
      toast.success(`医院 "${hospital?.name || ''}" 已删除`);
      return true;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || '删除医院失败';
      if (errorMsg.includes('关联') || errorMsg.includes('project') || errorMsg.includes('module')) {
        toast.error(`医院 "${hospital?.name}" 已有关联数据，无法删除`);
      } else {
        toast.error(errorMsg);
      }
      return false;
    }
  }, [hospitals]);

  return {
    hospitals,
    filteredHospitals,
    loading,
    error,
    searchTerm,
    setSearchTerm,
    refresh,
    createHospital,
    updateHospital,
    deleteHospital,
    checkDuplicate,
  };
}

export default useHospitals;
