import { useState, useEffect, useCallback } from 'react';
import { apiClient, ModuleFieldConfig, ModuleFieldData } from '@/services/api';

/**
 * 获取模块字段配置的 Hook
 */
export function useModuleFieldConfigs(moduleName?: string, fieldType?: 'baseline' | 'weekly') {
  const [configs, setConfigs] = useState<ModuleFieldConfig[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!moduleName) {
      setConfigs([]);
      return;
    }

    const loadConfigs = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await apiClient.getModuleFieldConfigs(moduleName, fieldType);
        setConfigs(data);
      } catch (err) {
        setError(err as Error);
        console.error('Failed to load field configs:', err);
      } finally {
        setLoading(false);
      }
    };

    loadConfigs();
  }, [moduleName, fieldType]);

  return { configs, loading, error };
}

/**
 * 获取所有模块字段配置的 Hook
 */
export function useAllModuleFieldConfigs() {
  const [configs, setConfigs] = useState<Record<string, { baseline: ModuleFieldConfig[]; weekly: ModuleFieldConfig[] }>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getAllModuleFieldConfigs();
      setConfigs(data);
    } catch (err) {
      setError(err as Error);
      console.error('Failed to load all field configs:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { configs, loading, error, refresh };
}

/**
 * 获取模块基线数据的 Hook
 */
export function useModuleBaseline(hospitalId?: string, moduleName?: string) {
  const [data, setData] = useState<ModuleFieldData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    if (!hospitalId || !moduleName) {
      setData(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await apiClient.getModuleFieldBaseline(hospitalId, moduleName);
      setData(result);
    } catch (err) {
      setError(err as Error);
      console.error('Failed to load baseline data:', err);
    } finally {
      setLoading(false);
    }
  }, [hospitalId, moduleName]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const save = useCallback(async (formData: Record<string, any>) => {
    if (!hospitalId || !moduleName) return null;

    try {
      const result = await apiClient.saveModuleFieldBaseline(hospitalId, moduleName, formData);
      setData(result);
      return result;
    } catch (err) {
      throw err;
    }
  }, [hospitalId, moduleName]);

  return { data, loading, error, refresh, save };
}

/**
 * 获取模块周数据的 Hook
 */
export function useModuleWeeklyData(
  hospitalId?: string,
  moduleName?: string,
  options?: { year?: number; weekNumber?: number; limit?: number }
) {
  const [data, setData] = useState<ModuleFieldData[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    if (!hospitalId || !moduleName) {
      setData([]);
      setTotal(0);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await apiClient.getModuleFieldWeeklyData(hospitalId, moduleName, options);
      setData(result.data);
      setTotal(result.total);
    } catch (err) {
      setError(err as Error);
      console.error('Failed to load weekly data:', err);
    } finally {
      setLoading(false);
    }
  }, [hospitalId, moduleName, options?.year, options?.weekNumber, options?.limit]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const save = useCallback(async (year: number, weekNumber: number, formData: Record<string, any>) => {
    if (!hospitalId || !moduleName) return null;

    try {
      const result = await apiClient.saveModuleFieldWeeklyData(hospitalId, moduleName, {
        year,
        weekNumber,
        ...formData,
      });
      await refresh();
      return result;
    } catch (err) {
      throw err;
    }
  }, [hospitalId, moduleName, refresh]);

  const remove = useCallback(async (id: string) => {
    try {
      await apiClient.deleteModuleFieldWeeklyData(id);
      await refresh();
    } catch (err) {
      throw err;
    }
  }, [refresh]);

  return { data, total, loading, error, refresh, save, remove };
}

/**
 * 获取医院所有模块基线数据的 Hook
 */
export function useAllModuleBaselines(hospitalId?: string) {
  const [data, setData] = useState<Record<string, ModuleFieldData>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    if (!hospitalId) {
      setData({});
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await apiClient.getAllModuleFieldBaselines(hospitalId);
      setData(result);
    } catch (err) {
      setError(err as Error);
      console.error('Failed to load all baselines:', err);
    } finally {
      setLoading(false);
    }
  }, [hospitalId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { data, loading, error, refresh };
}

/**
 * 计算公式求值工具函数
 */
export function evaluateFormula(
  formula: string,
  data: Record<string, any>,
  baselineData?: Record<string, any>
): number | null {
  try {
    let expression = formula;

    // 替换 baseline.xxx 引用
    expression = expression.replace(/baseline\.(\w+)/g, (_, key) => {
      const value = baselineData?.[key];
      return value !== undefined && value !== null ? String(value) : '0';
    });

    // 替换普通字段引用
    expression = expression.replace(/([a-zA-Z_]\w*)/g, (match) => {
      if (match === 'baseline') return match;
      const value = data[match];
      return value !== undefined && value !== null ? String(value) : '0';
    });

    // 安全求值
    if (!/^[\d\s+\-*/().]+$/.test(expression)) {
      return null;
    }

    // eslint-disable-next-line no-eval
    const result = eval(expression);
    return typeof result === 'number' && isFinite(result) ? result : null;
  } catch {
    return null;
  }
}

/**
 * 根据字段配置计算所有自动计算字段
 */
export function calculateAllFields(
  inputData: Record<string, any>,
  fieldConfigs: ModuleFieldConfig[],
  baselineData?: Record<string, any>
): Record<string, any> {
  const result = { ...inputData };

  // 按排序顺序处理
  const sortedConfigs = [...fieldConfigs].sort((a, b) => a.sortOrder - b.sortOrder);

  for (const config of sortedConfigs) {
    if (config.isAutoCalculated && config.calculationFormula) {
      const value = evaluateFormula(config.calculationFormula, result, baselineData);
      if (value !== null) {
        result[config.fieldKey] = config.dataType === 'percentage'
          ? Math.round(value * 100) / 100
          : Math.round(value);
      }
    }
  }

  return result;
}
