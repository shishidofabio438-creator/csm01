// ============================================================
// 桥接文件 - 运营数据管理
// 模拟数据已移除，请使用 API 获取真实数据
// ============================================================

// ============================================================
// 类型定义（保留）
// ============================================================

export interface HospitalBaseline {
  id: string;
  hospitalId: string;
  hospitalName: string;
  dailyRegistration: number;
  weeklyRegistration: number;
  monthlyRegistration: number;
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyOperationalData {
  id: string;
  hospitalId: string;
  year: number;
  weekNumber: number;
  weekLabel: string;
  departmentClicks: number;
  weeklyBaselineRegistration: number;
  userUsageRate: number;
  inquiryCount: number;
  fillRate: number;
  completedCount: number;
  completionRate: number;
  createdAt: string;
  updatedAt: string;
}

export interface TriageSystemBaseline {
  id: string;
  hospitalId: string;
  hospitalName: string;
  avgOnlineOutpatients: number;
  createdAt: string;
  updatedAt: string;
}

export interface TriageWeeklyData {
  id: string;
  hospitalId: string;
  year: number;
  weekNumber: number;
  weekLabel: string;
  avgOnlineOutpatients: number;
  triageClicks: number;
  totalUsage: number;
  usageRate: number;
  conversationCount: number;
  completedRecommendations: number;
  completionRate: number;
  registrationClicks: number;
  registrationRate: number;
  createdAt: string;
  updatedAt: string;
}

export interface TriageAnnualData {
  id: string;
  hospitalId: string;
  year: number;
  w52TotalUsage: number;
  w52AvgUsageRate: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// 工具函数（保留）
// ============================================================

// 获取当前周数
export function getCurrentWeekNumber(): { year: number; week: number } {
  const now = new Date();
  const year = now.getFullYear();
  const start = new Date(year, 0, 1);
  const diff = now.getTime() - start.getTime();
  const oneWeek = 1000 * 60 * 60 * 24 * 7;
  const week = Math.ceil((diff + start.getDay() * 24 * 60 * 60 * 1000) / oneWeek);
  return { year, week };
}

// 获取当月天数
export function getDaysInMonth(date: Date = new Date()): number {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

// 计算周挂号量
export function calculateWeeklyRegistration(daily: number): number {
  return daily * 7;
}

// 计算月挂号量
export function calculateMonthlyRegistration(daily: number, daysInMonth?: number): number {
  const days = daysInMonth || getDaysInMonth();
  return daily * days;
}

// 计算用户端使用率
export function calculateUsageRate(clicks: number, baseline: number): number {
  if (baseline === 0) return 0;
  return Math.round((clicks / baseline) * 10000) / 100;
}

// 分导诊系统计算函数
export function calculateTriageUsageRate(totalUsage: number, avgOutpatients: number): number {
  if (avgOutpatients === 0) return 0;
  return Math.round((totalUsage / avgOutpatients) * 10000) / 100;
}

export function calculateTriageCompletionRate(completedRecommendations: number, conversationCount: number): number {
  if (conversationCount === 0) return 0;
  return Math.round((completedRecommendations / conversationCount) * 10000) / 100;
}

export function calculateTriageRegistrationRate(registrationClicks: number, completedRecommendations: number): number {
  if (completedRecommendations === 0) return 0;
  return Math.round((registrationClicks / completedRecommendations) * 10000) / 100;
}

// ============================================================
// 以下为已废弃的模拟数据和函数 - 请使用 API 替代
// ============================================================

/** @deprecated 请使用 getOperationalData() API 获取基线数据 */
export const mockBaselines: HospitalBaseline[] = [];

/** @deprecated 请使用 getOperationalData() API 获取周数据 */
export const mockWeeklyData: WeeklyOperationalData[] = [];

/** @deprecated 请使用 getOperationalData() API 获取分导诊基线 */
export const mockTriageBaselines: TriageSystemBaseline[] = [];

/** @deprecated 请使用 getOperationalData() API 获取分导诊周数据 */
export const mockTriageWeeklyData: TriageWeeklyData[] = [];

/** @deprecated 请使用 getOperationalData() API 获取分导诊年度数据 */
export const mockTriageAnnualData: TriageAnnualData[] = [];

/** @deprecated 请使用后端API检查 */
export function isHospitalInitialized(_hospitalId: string): boolean {
  console.warn('[DEPRECATED] isHospitalInitialized: 请使用后端API检查');
  return false;
}

/** @deprecated 请使用后端API检查 */
export function isTriageInitialized(_hospitalId: string): boolean {
  console.warn('[DEPRECATED] isTriageInitialized: 请使用后端API检查');
  return false;
}

/** @deprecated 请使用 getOperationalData() API */
export function getHospitalBaseline(_hospitalId: string): HospitalBaseline | undefined {
  console.warn('[DEPRECATED] getHospitalBaseline: 请使用 getOperationalData() API');
  return undefined;
}

/** @deprecated 请使用 getOperationalData() API */
export function getTriageBaseline(_hospitalId: string): TriageSystemBaseline | undefined {
  console.warn('[DEPRECATED] getTriageBaseline: 请使用 getOperationalData() API');
  return undefined;
}

/** @deprecated 请使用 getOperationalData() API */
export function getHospitalWeeklyData(_hospitalId: string): WeeklyOperationalData[] {
  console.warn('[DEPRECATED] getHospitalWeeklyData: 请使用 getOperationalData() API');
  return [];
}

/** @deprecated 请使用 getOperationalData() API */
export function getTriageWeeklyData(_hospitalId: string): TriageWeeklyData[] {
  console.warn('[DEPRECATED] getTriageWeeklyData: 请使用 getOperationalData() API');
  return [];
}

/** @deprecated 请使用 getOperationalData() API */
export function getTriageAnnualData(_hospitalId: string, _year: number): TriageAnnualData | undefined {
  console.warn('[DEPRECATED] getTriageAnnualData: 请使用 getOperationalData() API');
  return undefined;
}
