// ============================================================
// 桥接文件 - 运营日志和周报数据
// 模拟数据已移除，请使用 API 获取真实数据
// ============================================================

import { startOfWeek, endOfWeek, format, isWithinInterval, isAfter, addHours } from "date-fns";
import { zhCN } from "date-fns/locale";

// ============================================================
// 类型定义（保留）
// ============================================================

// 日志类型
export interface OperationLog {
  id: string;
  projectId: string;
  date: string;
  content: string;
  operator: string;
  createdAt: string;
}

// 周报审核状态类型
export type WeeklyReportStatus = "draft" | "submitted" | "approved" | "rejected";

// 周报类型
export interface WeeklyReport {
  id: string;
  projectId: string;
  year: number;
  weekNumber: number;
  weekStartDate: string;
  weekEndDate: string;
  content: string;
  logs: string[];
  status: WeeklyReportStatus;
  submittedAt?: string;
  author: string;
  createdAt: string;
  reviewerId?: string;
  reviewerName?: string;
  reviewedAt?: string;
  reviewComment?: string;
}

// ============================================================
// 配置常量（保留）
// ============================================================

// 周报状态配置
export const weeklyReportStatusConfig: Record<WeeklyReportStatus, { label: string; bgClass: string; textClass: string; borderClass: string }> = {
  draft: { label: "草稿", bgClass: "bg-muted", textClass: "text-muted-foreground", borderClass: "border-border" },
  submitted: { label: "待审核", bgClass: "bg-warning/10", textClass: "text-warning", borderClass: "border-warning/30" },
  approved: { label: "已通过", bgClass: "bg-success/10", textClass: "text-success", borderClass: "border-success/30" },
  rejected: { label: "已驳回", bgClass: "bg-destructive/10", textClass: "text-destructive", borderClass: "border-destructive/30" },
};

// ============================================================
// 工具函数（保留）
// ============================================================

// 获取当前周信息
export function getCurrentWeekInfo(): { year: number; weekNumber: number; startDate: Date; endDate: Date } {
  const now = new Date();
  const start = startOfWeek(now, { weekStartsOn: 1 }); // 周一开始
  const end = endOfWeek(now, { weekStartsOn: 1 }); // 周日结束

  // 计算周数
  const firstDayOfYear = new Date(now.getFullYear(), 0, 1);
  const pastDaysOfYear = (now.getTime() - firstDayOfYear.getTime()) / 86400000;
  const weekNumber = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);

  return {
    year: now.getFullYear(),
    weekNumber,
    startDate: start,
    endDate: end,
  };
}

// 检查是否可以编辑周报（周六24点前可编辑）
export function canEditWeeklyReport(weekStartDate: string): boolean {
  const now = new Date();
  const weekStart = new Date(weekStartDate);
  const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });

  // 周六24点 = 周日0点
  const deadline = addHours(weekEnd, -24); // 周六24点

  return !isAfter(now, deadline);
}

// 格式化周报时间范围
export function formatWeekRange(startDate: string, endDate: string): string {
  const start = new Date(startDate);
  const end = new Date(endDate);
  return `${format(start, "MM月dd日", { locale: zhCN })} - ${format(end, "MM月dd日", { locale: zhCN })}`;
}

// ============================================================
// 以下为已废弃的模拟数据和函数 - 请使用 API 替代
// ============================================================

/** @deprecated 请使用 getOperationLogs() API 获取真实数据 */
export const mockLogs: OperationLog[] = [];

/** @deprecated 请使用 getWeeklyReports() API 获取真实数据 */
export const mockWeeklyReports: WeeklyReport[] = [];

/** @deprecated 请使用 getOperationLogs() API 获取数据 */
export function getLogsForCurrentWeek(projectId: string): OperationLog[] {
  console.warn('[DEPRECATED] getLogsForCurrentWeek: 请使用 getOperationLogs() API');
  const { startDate, endDate } = getCurrentWeekInfo();
  return mockLogs.filter(log => {
    if (log.projectId !== projectId) return false;
    const logDate = new Date(log.date);
    return isWithinInterval(logDate, { start: startDate, end: endDate });
  });
}

/** @deprecated 请使用 getWeeklyReports() API 检查 */
export function isWeeklyReportSubmitted(_projectId: string): boolean {
  console.warn('[DEPRECATED] isWeeklyReportSubmitted: 请使用 getWeeklyReports() API 检查');
  return false;
}

/** @deprecated 请使用 getWeeklyReports({ hospital_id }) API */
export function getProjectWeeklyReports(_projectId: string): WeeklyReport[] {
  console.warn('[DEPRECATED] getProjectWeeklyReports: 请使用 getWeeklyReports() API');
  return [];
}

/** @deprecated 请使用 getOperationLogs({ hospital_id }) API */
export function getProjectLogs(_projectId: string): OperationLog[] {
  console.warn('[DEPRECATED] getProjectLogs: 请使用 getOperationLogs() API');
  return [];
}
