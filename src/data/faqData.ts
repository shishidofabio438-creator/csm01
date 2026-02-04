// ============================================================
// 桥接文件 - FAQ数据管理
// 模拟数据已移除，请使用 API 获取真实数据
// ============================================================

import { getPinyinInitials as getPinyinInitialsFromLib } from '@/utils/pinyin';

// ============================================================
// 类型定义（保留）
// ============================================================

// FAQ 状态类型
export type FAQStatus = "草稿" | "待审核" | "已发布" | "已驳回";

// FAQ 分类类型
export type FAQCategory = "门诊" | "住院" | "检验" | "系统操作" | "其他";

// FAQ 条目
export interface FAQItem {
  id: string;
  category: FAQCategory;
  moduleName?: string;
  title: string;
  content: string;
  images?: string[];
  status: FAQStatus;
  reviewer: string;
  reviewerId: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  rejectReason?: string;
  relatedBugId?: string;
  likes: number;
  dislikes: number;
  favorites: number;
  views: number;
  tags?: string[];
}

// ============================================================
// 配置常量（保留）
// ============================================================

// 分类责任人映射
export const categoryReviewers: Record<FAQCategory, { id: string; name: string }> = {
  "门诊": { id: "u1", name: "李华" },
  "住院": { id: "u2", name: "陈强" },
  "检验": { id: "u3", name: "王敏" },
  "系统操作": { id: "u4", name: "张伟" },
  "其他": { id: "u5", name: "刘芳" },
};

// 状态颜色映射
export const faqStatusColorMap: Record<FAQStatus, { bg: string; text: string; dot: string }> = {
  "草稿": { bg: "bg-muted", text: "text-muted-foreground", dot: "bg-muted-foreground" },
  "待审核": { bg: "bg-warning/10", text: "text-warning", dot: "bg-warning" },
  "已发布": { bg: "bg-success/10", text: "text-success", dot: "bg-success" },
  "已驳回": { bg: "bg-destructive/10", text: "text-destructive", dot: "bg-destructive" },
};

// ============================================================
// 工具函数（保留）
// ============================================================

// 获取拼音首字母
export const getPinyinInitials = getPinyinInitialsFromLib;

// 搜索FAQ（支持关键词和拼音首字母）
export function searchFAQs(
  faqs: FAQItem[],
  query: string,
  filters?: {
    category?: FAQCategory;
    status?: FAQStatus;
    startDate?: string;
    endDate?: string;
  }
): FAQItem[] {
  let result = [...faqs];

  // 关键词/拼音搜索
  if (query) {
    const lowerQuery = query.toLowerCase();
    result = result.filter(faq => {
      const titleMatch = faq.title.toLowerCase().includes(lowerQuery);
      const pinyinMatch = getPinyinInitials(faq.title).includes(lowerQuery);
      const tagMatch = faq.tags?.some(tag =>
        tag.toLowerCase().includes(lowerQuery) ||
        getPinyinInitials(tag).includes(lowerQuery)
      );
      return titleMatch || pinyinMatch || tagMatch;
    });
  }

  // 分类筛选
  if (filters?.category) {
    result = result.filter(faq => faq.category === filters.category);
  }

  // 状态筛选
  if (filters?.status) {
    result = result.filter(faq => faq.status === filters.status);
  }

  // 日期范围筛选
  if (filters?.startDate) {
    result = result.filter(faq => faq.createdAt >= filters.startDate!);
  }
  if (filters?.endDate) {
    result = result.filter(faq => faq.createdAt <= filters.endDate!);
  }

  return result;
}

// 按有用性排序（点赞数 - 踩数）
export function sortByUsefulness(faqs: FAQItem[], ascending = false): FAQItem[] {
  return [...faqs].sort((a, b) => {
    const usefulnessA = a.likes - a.dislikes;
    const usefulnessB = b.likes - b.dislikes;
    return ascending ? usefulnessA - usefulnessB : usefulnessB - usefulnessA;
  });
}

// 获取FAQ统计数据
export function getFAQStats(faqs: FAQItem[]) {
  return {
    total: faqs.length,
    draft: faqs.filter(f => f.status === "草稿").length,
    pending: faqs.filter(f => f.status === "待审核").length,
    published: faqs.filter(f => f.status === "已发布").length,
    rejected: faqs.filter(f => f.status === "已驳回").length,
  };
}

// ============================================================
// 以下为已废弃的模拟数据 - 请使用 API 替代
// ============================================================

/** @deprecated 请使用 useFAQs() hook 或 getFAQs() 获取真实数据 */
export const mockFAQs: FAQItem[] = [];
