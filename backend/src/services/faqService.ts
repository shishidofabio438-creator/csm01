import db from '../database/connection';
import { FAQ } from '../types';
import { logger } from '../app';

export class FAQService {
  /**
   * 获取 FAQ 列表
   */
  async getFAQs(filters?: {
    status?: 'draft' | 'published' | 'archived';
    category?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ faqs: FAQ[]; total: number }> {
    let query = db('faqs');

    if (filters?.status) {
      query = query.where('status', filters.status);
    }
    if (filters?.category) {
      query = query.where('category', filters.category);
    }
    if (filters?.search) {
      query = query.where('title', 'ilike', `%${filters.search}%`)
        .orWhere('content', 'ilike', `%${filters.search}%`);
    }

    const total = await query.clone().count('* as count').first();
    const faqs = await query
      .orderBy('created_at', 'desc')
      .limit(filters?.limit || 50)
      .offset(filters?.offset || 0);

    return {
      faqs,
      total: Number(total?.count) || 0,
    };
  }

  /**
   * 获取 FAQ 详情
   */
  async getFAQById(id: string): Promise<FAQ | null> {
    const faq = await db('faqs').where('id', id).first();
    return faq || null;
  }

  /**
   * 创建 FAQ
   */
  async createFAQ(data: Omit<FAQ, 'id' | 'created_at' | 'updated_at'>): Promise<FAQ> {
    const [faq] = await db('faqs')
      .insert({
        ...data,
        status: data.status || 'draft',
      })
      .returning('*');

    logger.info(`FAQ created: ${faq.title}`);
    return faq;
  }

  /**
   * 更新 FAQ
   */
  async updateFAQ(id: string, data: Partial<FAQ>): Promise<FAQ> {
    const [faq] = await db('faqs')
      .where('id', id)
      .update(data)
      .returning('*');

    if (!faq) {
      throw new Error('FAQ not found');
    }

    logger.info(`FAQ updated: ${faq.title}`);
    return faq;
  }

  /**
   * 删除 FAQ
   */
  async deleteFAQ(id: string): Promise<void> {
    const result = await db('faqs').where('id', id).delete();
    if (result === 0) {
      throw new Error('FAQ not found');
    }
    logger.info(`FAQ deleted: ${id}`);
  }

  /**
   * 发布 FAQ
   */
  async publishFAQ(id: string, reviewedBy: string): Promise<FAQ> {
    const [faq] = await db('faqs')
      .where('id', id)
      .update({
        status: 'published',
        reviewed_by: reviewedBy,
      })
      .returning('*');

    if (!faq) {
      throw new Error('FAQ not found');
    }

    logger.info(`FAQ published: ${faq.title}`);
    return faq;
  }

  /**
   * 存档 FAQ
   */
  async archiveFAQ(id: string): Promise<FAQ> {
    const [faq] = await db('faqs')
      .where('id', id)
      .update({ status: 'archived' })
      .returning('*');

    if (!faq) {
      throw new Error('FAQ not found');
    }

    logger.info(`FAQ archived: ${faq.title}`);
    return faq;
  }

  /**
   * 获取已发布的 FAQ
   */
  async getPublishedFAQs(filters?: {
    category?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ faqs: FAQ[]; total: number }> {
    return this.getFAQs({
      status: 'published',
      ...filters,
    });
  }
}

export const faqService = new FAQService();
