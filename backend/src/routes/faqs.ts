import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, authorize } from '../middleware/auth';
import { faqService } from '../services/faqService';
import { AuthenticatedRequest, FAQ } from '../types';
import { logger } from '../app';

const router = Router();

// 验证 schema
const createFAQSchema = z.object({
  title: z.string().min(1).max(500),
  content: z.string().min(1),
  category: z.string().optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
});

const updateFAQSchema = createFAQSchema.partial();

/**
 * GET /api/faqs
 * 获取 FAQ 列表
 */
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status, category, search, limit, offset } = req.query;

    const { faqs, total } = await faqService.getFAQs({
      status: status as any,
      category: category as string,
      search: search as string,
      limit: limit ? parseInt(limit as string) : 50,
      offset: offset ? parseInt(offset as string) : 0,
    });

    res.json({
      data: faqs,
      total,
      limit: limit ? parseInt(limit as string) : 50,
      offset: offset ? parseInt(offset as string) : 0,
    });
  } catch (error: any) {
    logger.error('Get FAQs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/faqs/published
 * 获取已发布的 FAQ
 */
router.get('/published', async (req: Request, res: Response) => {
  try {
    const { category, search, limit, offset } = req.query;

    const { faqs, total } = await faqService.getPublishedFAQs({
      category: category as string,
      search: search as string,
      limit: limit ? parseInt(limit as string) : 50,
      offset: offset ? parseInt(offset as string) : 0,
    });

    res.json({
      data: faqs,
      total,
      limit: limit ? parseInt(limit as string) : 50,
      offset: offset ? parseInt(offset as string) : 0,
    });
  } catch (error: any) {
    logger.error('Get published FAQs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/faqs/:id
 * 获取 FAQ 详情
 */
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const faq = await faqService.getFAQById(req.params.id);

    if (!faq) {
      return res.status(404).json({ error: 'FAQ not found' });
    }

    res.json({ data: faq });
  } catch (error: any) {
    logger.error('Get FAQ error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/faqs
 * 创建 FAQ
 */
router.post('/', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createFAQSchema.parse(req.body);

    const faq = await faqService.createFAQ({
      ...data,
      created_by: req.user?.id,
    } as Omit<FAQ, 'id' | 'created_at' | 'updated_at'>);

    res.status(201).json({ data: faq });
  } catch (error: any) {
    logger.error('Create FAQ error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/faqs/:id
 * 更新 FAQ
 */
router.put('/:id', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = updateFAQSchema.parse(req.body);

    const faq = await faqService.updateFAQ(req.params.id, data as Partial<FAQ>);

    res.json({ data: faq });
  } catch (error: any) {
    logger.error('Update FAQ error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/faqs/:id
 * 删除 FAQ
 */
router.delete('/:id', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    await faqService.deleteFAQ(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    logger.error('Delete FAQ error:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/faqs/:id/publish
 * 发布 FAQ
 */
router.put('/:id/publish', authenticateToken, authorize(['admin', 'faq_reviewer']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const faq = await faqService.publishFAQ(req.params.id, req.user.id);

    res.json({ data: faq });
  } catch (error: any) {
    logger.error('Publish FAQ error:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/faqs/:id/archive
 * 存档 FAQ
 */
router.put('/:id/archive', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const faq = await faqService.archiveFAQ(req.params.id);

    res.json({ data: faq });
  } catch (error: any) {
    logger.error('Archive FAQ error:', error);
    res.status(400).json({ error: error.message });
  }
});

export default router;
