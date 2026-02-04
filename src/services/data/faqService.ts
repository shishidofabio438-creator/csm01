// FAQ数据服务层
import { apiClient } from '@/services/api';
import type { FAQ, FAQStatus } from '@/types/models';

// 获取FAQ列表
export async function getFAQs(params?: {
  category?: string;
  status?: FAQStatus;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<FAQ[]> {
  try {
    const response = await apiClient.getFAQs(params);
    return (response.data || []).map(normalizeFAQ);
  } catch (error) {
    console.error('Failed to fetch FAQs:', error);
    throw error;
  }
}

// 获取已发布的FAQ
export async function getPublishedFAQs(params?: {
  category?: string;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<FAQ[]> {
  try {
    const response = await apiClient.getPublishedFAQs(params);
    return (response.data || []).map(normalizeFAQ);
  } catch (error) {
    console.error('Failed to fetch published FAQs:', error);
    throw error;
  }
}

// 创建FAQ
export async function createFAQ(data: {
  title: string;
  content: string;
  category?: string;
}): Promise<FAQ> {
  const result = await apiClient.createFAQ({
    ...data,
    status: 'draft',
  });
  return normalizeFAQ(result);
}

// 更新FAQ
export async function updateFAQ(
  id: string,
  data: Partial<FAQ>
): Promise<FAQ> {
  const result = await apiClient.updateFAQ(id, data);
  return normalizeFAQ(result);
}

// 发布FAQ
export async function publishFAQ(id: string): Promise<FAQ> {
  const result = await apiClient.publishFAQ(id);
  return normalizeFAQ(result);
}

// 标准化FAQ数据
function normalizeFAQ(data: any): FAQ {
  return {
    id: data.id,
    title: data.title,
    content: data.content,
    category: data.category,
    status: data.status,
    created_by: data.created_by || data.createdBy,
    creator: data.creator,
    reviewed_by: data.reviewed_by || data.reviewedBy,
    reviewer: data.reviewer,
    created_at: data.created_at || data.createdAt,
    updated_at: data.updated_at || data.updatedAt,
  };
}

// FAQ状态配置
export const faqStatusConfig = {
  draft: { label: '草稿', class: 'bg-muted text-muted-foreground' },
  published: { label: '已发布', class: 'bg-success/10 text-success' },
  archived: { label: '已归档', class: 'bg-warning/10 text-warning' },
};

// FAQ分类列表
export const faqCategories = [
  '产品功能',
  '操作指南',
  '常见问题',
  '技术支持',
  '其他',
];
