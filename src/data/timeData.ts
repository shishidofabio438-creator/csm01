// ============================================================
// 桥接文件 - 工时录入数据
// 模拟数据已移除，请使用 API 获取真实数据
// ============================================================

// ============================================================
// 类型定义（保留）
// ============================================================

export interface TimeEntry {
  id: string;
  hospitalId: string;
  hospitalName: string;
  moduleId: string;
  moduleName: string;
  personName: string;
  date: string;
  hours: number;
  isPostAcceptance: boolean;
  description?: string;
  year?: number;
  weekNumber?: number;
}

// ============================================================
// 工具函数（保留）
// ============================================================

// 按医院统计工时
export function getTimeStatsByHospital(entries: TimeEntry[]) {
  const stats: Record<string, { hospitalName: string; preAcceptance: number; postAcceptance: number; total: number }> = {};

  entries.forEach(entry => {
    const hours = Number(entry.hours) || 0;
    if (!stats[entry.hospitalId]) {
      stats[entry.hospitalId] = {
        hospitalName: entry.hospitalName,
        preAcceptance: 0,
        postAcceptance: 0,
        total: 0,
      };
    }
    if (entry.isPostAcceptance) {
      stats[entry.hospitalId].postAcceptance += hours;
    } else {
      stats[entry.hospitalId].preAcceptance += hours;
    }
    stats[entry.hospitalId].total += hours;
  });

  return Object.entries(stats).map(([id, data]) => ({ id, ...data }));
}

// 按模块统计工时
export function getTimeStatsByModule(entries: TimeEntry[]) {
  const stats: Record<string, { moduleName: string; preAcceptance: number; postAcceptance: number; total: number }> = {};

  entries.forEach(entry => {
    const hours = Number(entry.hours) || 0;
    if (!stats[entry.moduleName]) {
      stats[entry.moduleName] = {
        moduleName: entry.moduleName,
        preAcceptance: 0,
        postAcceptance: 0,
        total: 0,
      };
    }
    if (entry.isPostAcceptance) {
      stats[entry.moduleName].postAcceptance += hours;
    } else {
      stats[entry.moduleName].preAcceptance += hours;
    }
    stats[entry.moduleName].total += hours;
  });

  return Object.entries(stats).map(([name, data]) => ({ id: name, ...data }));
}

// 按人员统计工时
export function getTimeStatsByPerson(entries: TimeEntry[]) {
  const stats: Record<string, { personName: string; preAcceptance: number; postAcceptance: number; total: number }> = {};

  entries.forEach(entry => {
    const hours = Number(entry.hours) || 0;
    if (!stats[entry.personName]) {
      stats[entry.personName] = {
        personName: entry.personName,
        preAcceptance: 0,
        postAcceptance: 0,
        total: 0,
      };
    }
    if (entry.isPostAcceptance) {
      stats[entry.personName].postAcceptance += hours;
    } else {
      stats[entry.personName].preAcceptance += hours;
    }
    stats[entry.personName].total += hours;
  });

  return Object.entries(stats).map(([name, data]) => ({ id: name, ...data }));
}

// ============================================================
// 以下为已废弃的模拟数据 - 请使用 API 替代
// ============================================================

/** @deprecated 请使用 getTimeStatistics() API 获取真实数据 */
export const mockTimeEntries: TimeEntry[] = [];
