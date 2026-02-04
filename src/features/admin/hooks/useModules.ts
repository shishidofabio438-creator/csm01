// 模块管理 Hook
import { useState, useEffect, useCallback } from 'react';
import { moduleApi } from '../services/adminApi';
import { toast } from 'sonner';
import { mockModules, type Module } from '@/data/masterData';

export interface UseModulesReturn {
  modules: Module[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createModule: (data: CreateModuleData) => Promise<Module | null>;
  updateModule: (id: string, data: UpdateModuleData) => Promise<Module | null>;
  deleteModule: (id: string) => Promise<boolean>;
  checkDuplicate: (name: string, excludeId?: string) => boolean;
}

export interface CreateModuleData {
  name: string;
  description?: string;
  hospitalId?: string;
}

export interface UpdateModuleData {
  name?: string;
  description?: string;
  hospitalId?: string;
}

export function useModules(): UseModulesReturn {
  const [modules, setModules] = useState<Module[]>(mockModules);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // 模块API可能需要hospitalId，这里先使用mock数据
      // const response = await apiClient.getModulesByHospital(hospitalId);
      // setModules(response.data);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || '获取模块列表失败';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const checkDuplicate = useCallback((name: string, excludeId?: string): boolean => {
    return excludeId
      ? modules.some(m => m.name === name && m.id !== excludeId)
      : modules.some(m => m.name === name);
  }, [modules]);

  const createModule = useCallback(async (data: CreateModuleData): Promise<Module | null> => {
    try {
      const response = await moduleApi.create(data);
      const createdModule = response.data || response;

      const newModule: Module = {
        id: createdModule.id || `m${Date.now()}`,
        name: data.name,
        description: data.description,
        hospitalId: data.hospitalId,
      };

      setModules(prev => [...prev, newModule]);
      toast.success(`模块 "${data.name}" 已添加`);
      return newModule;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || '添加模块失败';
      toast.error(errorMsg);
      return null;
    }
  }, []);

  const updateModule = useCallback(async (id: string, data: UpdateModuleData): Promise<Module | null> => {
    try {
      await moduleApi.update(id, data);

      let updatedModule: Module | null = null;
      setModules(prev => prev.map(m => {
        if (m.id === id) {
          updatedModule = {
            ...m,
            name: data.name || m.name,
            description: data.description !== undefined ? data.description : m.description,
            hospitalId: data.hospitalId !== undefined ? data.hospitalId : m.hospitalId,
          };
          return updatedModule;
        }
        return m;
      }));

      toast.success(`模块 "${data.name}" 已更新`);
      return updatedModule;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || '更新模块失败';
      toast.error(errorMsg);
      return null;
    }
  }, []);

  const deleteModule = useCallback(async (id: string): Promise<boolean> => {
    const module = modules.find(m => m.id === id);
    try {
      await moduleApi.delete(id);
      setModules(prev => prev.filter(m => m.id !== id));
      toast.success(`模块 "${module?.name || ''}" 已删除`);
      return true;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || '删除模块失败';
      if (errorMsg.includes('关联') || errorMsg.includes('data')) {
        toast.error(`模块 "${module?.name}" 已有关联数据，无法删除`);
      } else {
        toast.error(errorMsg);
      }
      return false;
    }
  }, [modules]);

  return {
    modules,
    loading,
    error,
    refresh,
    createModule,
    updateModule,
    deleteModule,
    checkDuplicate,
  };
}
