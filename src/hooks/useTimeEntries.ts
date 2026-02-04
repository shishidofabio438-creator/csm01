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
        // 尝试从API获取数据
        const data = await apiClient.get('/time-entries');
        if (data && Array.isArray(data) && data.length > 0) {
          setEntries(data);
          return;
        }
      } catch {
        // API不可用，尝试localStorage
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
