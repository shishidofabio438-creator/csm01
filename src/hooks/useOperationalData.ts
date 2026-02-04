import { useState, useEffect, useMemo } from "react";
import { apiClient } from "@/services/api";

// 运营数据记录
export interface OperationalRecord {
  id: string;
  hospitalId: string;
  hospitalName: string;
  moduleName: string;
  year: number;
  month: number;
  week: number;
  quarter: number;
  // 核心指标
  usageCount: number; // 使用量
  activeUsers: number; // 活跃用户
  completionRate: number; // 完成率 (%)
  satisfactionRate: number; // 满意度 (%)
  // 元数据
  createdAt: string;
  updatedAt: string;
}

// 时间维度
export type TimeDimension = "week" | "month" | "quarter" | "year";

const STORAGE_KEY = "operational_data";

// 从API加载运营数据
async function loadOperationalDataFromAPI(): Promise<OperationalRecord[]> {
  try {
    const hospitals = await apiClient.get('/hospitals/with-modules');
    if (!hospitals || !Array.isArray(hospitals) || hospitals.length === 0) {
      return [];
    }

    const records: OperationalRecord[] = [];
    hospitals.forEach((hospital: any) => {
      const modules = hospital.modules || [];
      modules.forEach((mod: any) => {
        for (let weekOffset = 0; weekOffset < 12; weekOffset++) {
          const date = new Date();
          date.setDate(date.getDate() - weekOffset * 7);

          const year = date.getFullYear();
          const month = date.getMonth() + 1;
          const week = getWeekNumber(date);
          const quarter = Math.ceil(month / 3);

          records.push({
            id: `op_${hospital.id}_${mod.id}_${year}_w${week}`,
            hospitalId: hospital.id,
            hospitalName: hospital.name,
            moduleName: mod.name,
            year,
            month,
            week,
            quarter,
            usageCount: 0,
            activeUsers: 0,
            completionRate: 0,
            satisfactionRate: 0,
            createdAt: date.toISOString(),
            updatedAt: date.toISOString(),
          });
        }
      });
    });

    return records;
  } catch {
    return [];
  }
}

function getWeekNumber(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 1);
  const diff = date.getTime() - start.getTime();
  const oneWeek = 1000 * 60 * 60 * 24 * 7;
  return Math.ceil((diff + start.getDay() * 24 * 60 * 60 * 1000) / oneWeek);
}

export function useOperationalData() {
  const [records, setRecords] = useState<OperationalRecord[]>([]);

  useEffect(() => {
    const loadData = async () => {
      // 先尝试localStorage
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          setRecords(JSON.parse(stored));
          return;
        } catch {
          // 解析失败，从API加载
        }
      }

      // 从API加载
      const apiData = await loadOperationalDataFromAPI();
      if (apiData.length > 0) {
        setRecords(apiData);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(apiData));
      }
    };
    loadData();
  }, []);

  const saveRecords = (newRecords: OperationalRecord[]) => {
    setRecords(newRecords);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newRecords));
  };

  const addRecord = (record: Omit<OperationalRecord, "id" | "createdAt" | "updatedAt">) => {
    const newRecord: OperationalRecord = {
      ...record,
      id: `op_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    saveRecords([newRecord, ...records]);
    return newRecord;
  };

  const addRecords = (newRecordsData: Omit<OperationalRecord, "id" | "createdAt" | "updatedAt">[]) => {
    const now = new Date().toISOString();
    const newRecords: OperationalRecord[] = newRecordsData.map((record, index) => ({
      ...record,
      id: `op_${Date.now()}_${index}`,
      createdAt: now,
      updatedAt: now,
    }));
    saveRecords([...newRecords, ...records]);
    return newRecords;
  };

  const updateRecord = (id: string, updates: Partial<OperationalRecord>) => {
    const newRecords = records.map((r) =>
      r.id === id ? { ...r, ...updates, updatedAt: new Date().toISOString() } : r
    );
    saveRecords(newRecords);
  };

  const deleteRecord = (id: string) => {
    saveRecords(records.filter((r) => r.id !== id));
  };

  // 按时间维度聚合数据
  const getAggregatedData = (dimension: TimeDimension, year?: number) => {
    const targetYear = year || new Date().getFullYear();
    const filtered = records.filter(r => r.year === targetYear);
    
    const groupKey = (r: OperationalRecord) => {
      switch (dimension) {
        case "week": return `${r.year}-W${r.week}`;
        case "month": return `${r.year}-${r.month}月`;
        case "quarter": return `${r.year}年Q${r.quarter}`;
        case "year": return `${r.year}年`;
      }
    };

    const groups: Record<string, OperationalRecord[]> = {};
    filtered.forEach(r => {
      const key = groupKey(r);
      if (!groups[key]) groups[key] = [];
      groups[key].push(r);
    });

    return Object.entries(groups).map(([period, recs]) => ({
      period,
      totalUsage: recs.reduce((sum, r) => sum + r.usageCount, 0),
      avgActiveUsers: Math.round(recs.reduce((sum, r) => sum + r.activeUsers, 0) / recs.length),
      avgCompletionRate: Math.round(recs.reduce((sum, r) => sum + r.completionRate, 0) / recs.length),
      avgSatisfaction: Math.round(recs.reduce((sum, r) => sum + r.satisfactionRate, 0) / recs.length),
      recordCount: recs.length,
    }));
  };

  // 按模块聚合
  const getModuleStats = (dimension: TimeDimension) => {
    const stats: Record<string, { totalUsage: number; avgCompletion: number; count: number }> = {};
    
    records.forEach(r => {
      if (!stats[r.moduleName]) {
        stats[r.moduleName] = { totalUsage: 0, avgCompletion: 0, count: 0 };
      }
      stats[r.moduleName].totalUsage += r.usageCount;
      stats[r.moduleName].avgCompletion += r.completionRate;
      stats[r.moduleName].count += 1;
    });

    return Object.entries(stats).map(([moduleName, data]) => ({
      moduleName,
      totalUsage: data.totalUsage,
      avgCompletionRate: Math.round(data.avgCompletion / data.count),
      recordCount: data.count,
    }));
  };

  // 按医院聚合
  const getHospitalStats = () => {
    const stats: Record<string, { hospitalName: string; totalUsage: number; moduleCount: number; avgCompletion: number; count: number }> = {};
    
    records.forEach(r => {
      if (!stats[r.hospitalId]) {
        stats[r.hospitalId] = { hospitalName: r.hospitalName, totalUsage: 0, moduleCount: 0, avgCompletion: 0, count: 0 };
      }
      stats[r.hospitalId].totalUsage += r.usageCount;
      stats[r.hospitalId].avgCompletion += r.completionRate;
      stats[r.hospitalId].count += 1;
    });

    // Count unique modules per hospital
    const modulesByHospital: Record<string, Set<string>> = {};
    records.forEach(r => {
      if (!modulesByHospital[r.hospitalId]) modulesByHospital[r.hospitalId] = new Set();
      modulesByHospital[r.hospitalId].add(r.moduleName);
    });

    return Object.entries(stats).map(([hospitalId, data]) => ({
      hospitalId,
      hospitalName: data.hospitalName,
      totalUsage: data.totalUsage,
      moduleCount: modulesByHospital[hospitalId]?.size || 0,
      avgCompletionRate: Math.round(data.avgCompletion / data.count),
    }));
  };

  // 获取趋势数据用于图表
  const getTrendData = (moduleName: string, dimension: TimeDimension) => {
    const moduleRecords = records.filter(r => r.moduleName === moduleName);
    const hospitals = [...new Set(moduleRecords.map(r => r.hospitalName))];
    
    const groupKey = (r: OperationalRecord) => {
      switch (dimension) {
        case "week": return `第${r.week}周`;
        case "month": return `${r.month}月`;
        case "quarter": return `Q${r.quarter}`;
        case "year": return `${r.year}年`;
      }
    };

    const periods = [...new Set(moduleRecords.map(groupKey))].sort();
    
    const data = periods.map(period => {
      const entry: { date: string; [key: string]: string | number } = { date: period };
      hospitals.forEach(hospital => {
        const rec = moduleRecords.find(r => groupKey(r) === period && r.hospitalName === hospital);
        entry[hospital] = rec?.usageCount || 0;
      });
      return entry;
    });

    return { data, hospitals };
  };

  return {
    records,
    addRecord,
    addRecords,
    updateRecord,
    deleteRecord,
    getAggregatedData,
    getModuleStats,
    getHospitalStats,
    getTrendData,
  };
}
