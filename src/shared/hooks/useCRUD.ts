// 通用CRUD Hook
import { useState, useCallback } from 'react';
import { toast } from 'sonner';

export interface CRUDState<T> {
  items: T[];
  loading: boolean;
  error: string | null;
}

export interface CRUDActions<T, CreateData, UpdateData> {
  setItems: React.Dispatch<React.SetStateAction<T[]>>;
  create: (data: CreateData) => Promise<T | null>;
  update: (id: string, data: UpdateData) => Promise<T | null>;
  remove: (id: string) => Promise<boolean>;
  refresh: () => Promise<void>;
}

export interface CRUDConfig<T, CreateData, UpdateData> {
  fetchFn: () => Promise<T[]>;
  createFn: (data: CreateData) => Promise<T>;
  updateFn: (id: string, data: UpdateData) => Promise<T>;
  deleteFn: (id: string) => Promise<void>;
  entityName: string;
  getItemName?: (item: T) => string;
}

export function useCRUD<T extends { id: string }, CreateData, UpdateData>(
  config: CRUDConfig<T, CreateData, UpdateData>
): CRUDState<T> & CRUDActions<T, CreateData, UpdateData> {
  const { fetchFn, createFn, updateFn, deleteFn, entityName, getItemName } = config;

  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchFn();
      setItems(data);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || `获取${entityName}列表失败`;
      setError(errorMsg);
      console.error(`[useCRUD] Failed to fetch ${entityName}:`, err);
    } finally {
      setLoading(false);
    }
  }, [fetchFn, entityName]);

  const create = useCallback(async (data: CreateData): Promise<T | null> => {
    try {
      const newItem = await createFn(data);
      setItems(prev => [...prev, newItem]);
      const itemName = getItemName ? getItemName(newItem) : entityName;
      toast.success(`${itemName} 已创建`);
      return newItem;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || `创建${entityName}失败`;
      toast.error(errorMsg);
      console.error(`[useCRUD] Failed to create ${entityName}:`, err);
      return null;
    }
  }, [createFn, entityName, getItemName]);

  const update = useCallback(async (id: string, data: UpdateData): Promise<T | null> => {
    try {
      const updatedItem = await updateFn(id, data);
      setItems(prev => prev.map(item => item.id === id ? updatedItem : item));
      const itemName = getItemName ? getItemName(updatedItem) : entityName;
      toast.success(`${itemName} 已更新`);
      return updatedItem;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || `更新${entityName}失败`;
      toast.error(errorMsg);
      console.error(`[useCRUD] Failed to update ${entityName}:`, err);
      return null;
    }
  }, [updateFn, entityName, getItemName]);

  const remove = useCallback(async (id: string): Promise<boolean> => {
    const item = items.find(i => i.id === id);
    try {
      await deleteFn(id);
      setItems(prev => prev.filter(i => i.id !== id));
      const itemName = item && getItemName ? getItemName(item) : entityName;
      toast.success(`${itemName} 已删除`);
      return true;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || `删除${entityName}失败`;
      toast.error(errorMsg);
      console.error(`[useCRUD] Failed to delete ${entityName}:`, err);
      return false;
    }
  }, [deleteFn, entityName, getItemName, items]);

  return {
    items,
    loading,
    error,
    setItems,
    create,
    update,
    remove,
    refresh,
  };
}
