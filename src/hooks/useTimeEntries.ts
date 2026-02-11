import { useState, useEffect } from "react";
import { TimeEntry } from "@/data/timeData";
import { apiClient } from "@/services/api";

const STORAGE_KEY = "time_entries";

export function useTimeEntries() {
  const [entries, setEntries] = useState<TimeEntry[]>([]);

  // Initialize from API or localStorage
  useEffect(() => {
    const loadEntries = async () => {
      try {
        // 从API获取工时统计数据
        const response = await apiClient.getTimeStatistics({});
        if (response && response.data && Array.isArray(response.data)) {
          // 转换API数据格式为TimeEntry格式
          const timeEntries: TimeEntry[] = response.data.map((item: any) => ({
            id: item.id,
            hospitalId: item.hospital_id,
            hospitalName: item.hospital_name || "未知医院",
            moduleId: item.module_id,
            moduleName: item.module_name || "未知模块",
            hours: typeof item.time_spent_hours === 'number' ? item.time_spent_hours : parseFloat(item.time_spent_hours) || 0,
            isPostAcceptance: item.is_post_acceptance || false,
            description: item.description || "",
            date: item.created_at ? item.created_at.split('T')[0] : new Date().toISOString().split('T')[0],
            personName: item.created_by_name || "未知",
            year: item.year,
            weekNumber: item.week_number,
          }));
          setEntries(timeEntries);
          return;
        }
      } catch (error) {
        console.error('Failed to load time entries from API:', error);
        // API失败，尝试localStorage
      }

      // 回退到localStorage
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          setEntries(JSON.parse(stored));
        } catch {
          setEntries([]);
        }
      }
    };
    loadEntries();
  }, []);

  const saveEntries = (newEntries: TimeEntry[]) => {
    setEntries(newEntries);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newEntries));
  };

  const addEntry = (entry: Omit<TimeEntry, "id">) => {
    const newEntry: TimeEntry = {
      ...entry,
      id: `t${Date.now()}`,
    };
    saveEntries([newEntry, ...entries]);
    return newEntry;
  };

  const updateEntry = (id: string, updates: Partial<TimeEntry>) => {
    const newEntries = entries.map((e) =>
      e.id === id ? { ...e, ...updates } : e
    );
    saveEntries(newEntries);
  };

  const deleteEntry = (id: string) => {
    saveEntries(entries.filter((e) => e.id !== id));
  };

  const getEntriesByHospital = (hospitalId: string) => {
    return entries.filter((e) => e.hospitalId === hospitalId);
  };

  return {
    entries,
    addEntry,
    updateEntry,
    deleteEntry,
    getEntriesByHospital,
  };
}
