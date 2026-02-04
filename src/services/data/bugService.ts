// Bug数据服务层
import { apiClient } from '@/services/api';
import type { Bug, BugPriority, BugStatus } from '@/types/models';

// 获取Bug列表
export async function getBugs(params?: {
  hospital_id?: string;
  module_id?: string;
  status?: BugStatus;
  priority?: BugPriority;
  limit?: number;
  offset?: number;
}): Promise<Bug[]> {
  try {
    const response = await apiClient.getBugs(params);
    return (response.data || []).map(normalizeBug);
  } catch (error) {
    console.error('Failed to fetch bugs:', error);
    throw error;
  }
}

// 获取医院的Bug列表
export async function getBugsByHospital(hospitalId: string): Promise<Bug[]> {
  return getBugs({ hospital_id: hospitalId });
}

// 获取模块的Bug列表
export async function getBugsByModule(moduleId: string): Promise<Bug[]> {
  return getBugs({ module_id: moduleId });
}

// 创建Bug
export async function createBug(data: {
  hospital_id: string;
  module_id?: string;
  title: string;
  description?: string;
  priority: BugPriority;
}): Promise<Bug> {
  const result = await apiClient.createBug({
    ...data,
    status: 'open',
  });
  return normalizeBug(result);
}

// 更新Bug
export async function updateBug(
  id: string,
  data: Partial<Bug>
): Promise<Bug> {
  const result = await apiClient.updateBug(id, data);
  return normalizeBug(result);
}

// 更新Bug状态
export async function updateBugStatus(id: string, status: BugStatus): Promise<Bug> {
  const result = await apiClient.updateBugStatus(id, status);
  return normalizeBug(result);
}

// 分配Bug
export async function assignBug(id: string, assignedTo: string): Promise<Bug> {
  const result = await apiClient.assignBug(id, assignedTo);
  return normalizeBug(result);
}

// 标准化Bug数据
function normalizeBug(data: any): Bug {
  return {
    id: data.id,
    hospital_id: data.hospital_id || data.hospitalId,
    module_id: data.module_id || data.moduleId,
    title: data.title,
    description: data.description,
    priority: data.priority,
    status: data.status,
    assigned_to: data.assigned_to || data.assignedTo,
    assignee: data.assignee,
    created_by: data.created_by || data.createdBy,
    creator: data.creator,
    created_at: data.created_at || data.createdAt,
    updated_at: data.updated_at || data.updatedAt,
  };
}

// Bug优先级配置
export const bugPriorityConfig = {
  high: { label: '高', class: 'bg-destructive/10 text-destructive border-destructive/30' },
  medium: { label: '中', class: 'bg-warning/10 text-warning border-warning/30' },
  low: { label: '低', class: 'bg-muted text-muted-foreground border-border' },
};

// Bug状态配置
export const bugStatusConfig = {
  open: { label: '待处理', class: 'bg-destructive/10 text-destructive' },
  in_progress: { label: '处理中', class: 'bg-primary/10 text-primary' },
  resolved: { label: '已解决', class: 'bg-success/10 text-success' },
  closed: { label: '已关闭', class: 'bg-muted text-muted-foreground' },
};
