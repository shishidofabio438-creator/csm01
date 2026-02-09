// ============================================================
// 桥接文件 - Bug数据管理
// 模拟数据已移除，请使用 API 获取真实数据
// ============================================================

// 从类型文件重新导出
export type { BugPriority, BugStatus, Bug } from '@/types/models';

// ============================================================
// 配置常量（保留）
// ============================================================

// 优先级标签配置
export const priorityLabels: Record<string, { label: string; class: string }> = {
  fatal: { label: "致命", class: "bg-purple-500/10 text-purple-600 border-purple-500/30" },
  high: { label: "高", class: "bg-destructive/10 text-destructive border-destructive/30" },
  medium: { label: "中", class: "bg-warning/10 text-warning border-warning/30" },
  low: { label: "低", class: "bg-muted text-muted-foreground border-border" },
};

// 状态标签配置
export const bugStatusLabels: Record<string, { label: string; class: string }> = {
  open: { label: "待处理", class: "bg-destructive/10 text-destructive" },
  in_progress: { label: "处理中", class: "bg-primary/10 text-primary" },
  resolved: { label: "已解决", class: "bg-success/10 text-success" },
  closed: { label: "已关闭", class: "bg-muted text-muted-foreground" },
  converted_to_faq: { label: "已转FAQ", class: "bg-purple-500/10 text-purple-600" },
};

// Excel导入格式说明
export const bugImportFormat = {
  required: ["hospitalName", "moduleName", "title", "reporter"],
  optional: ["description", "priority"],
  example: {
    hospitalName: "上海长海医院",
    moduleName: "智慧检验",
    title: "报告显示异常",
    reporter: "张三",
    description: "可选描述",
    priority: "medium",
  },
};

// ============================================================
// 工具函数（保留）
// ============================================================

// Bug接口 - 用于本地验证
interface BugLike {
  hospitalName?: string;
  moduleName?: string;
  title?: string;
  reporter?: string;
}

// 验证导入的Bug数据
export function validateBugImport(data: BugLike, hospitalNames: string[]): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!data.hospitalName) {
    errors.push("医院名称不能为空");
  } else if (!hospitalNames.includes(data.hospitalName)) {
    // 尝试模糊匹配
    const match = hospitalNames.find(h =>
      h.includes(data.hospitalName!) || data.hospitalName!.includes(h)
    );
    if (!match) {
      errors.push(`医院名称 "${data.hospitalName}" 不存在，请检查`);
    }
  }

  if (!data.moduleName) {
    errors.push("业务模块不能为空");
  }

  if (!data.title) {
    errors.push("问题标题不能为空");
  }

  if (!data.reporter) {
    errors.push("录入人不能为空");
  }

  return { valid: errors.length === 0, errors };
}

// ============================================================
// 以下为已废弃的模拟数据 - 请使用 API 替代
// ============================================================

/** @deprecated 请使用 useBugs() hook 或 getBugs() 获取真实数据 */
export const mockBugs: any[] = [];

/** @deprecated 请使用 getBugs({ projectId }) API 过滤 */
export function getProjectBugs(_projectId: string): any[] {
  console.warn('[DEPRECATED] getProjectBugs: 请使用 getBugs({ hospital_id }) API 获取数据');
  return [];
}

/** @deprecated 请使用 useBugs() hook 获取真实数据 */
export function getAllBugs(): any[] {
  console.warn('[DEPRECATED] getAllBugs: 请使用 useBugs() hook 获取数据');
  return [];
}

/** @deprecated 请使用 getBugs({ status: "resolved" }) API 过滤 */
export function getConvertibleBugs(): any[] {
  console.warn('[DEPRECATED] getConvertibleBugs: 请使用 getBugs({ status: "resolved" }) API 过滤');
  return [];
}

/** @deprecated 请使用 getDashboardStats() 获取统计数据 */
export function getBugStats() {
  console.warn('[DEPRECATED] getBugStats: 请使用 getDashboardStats() 获取统计数据');
  return {
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    convertedToFaq: 0,
  };
}
