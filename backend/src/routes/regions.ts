import { Router, Response } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { authenticateToken, authorize } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';
import { logger } from '../app';
import db from '../database/connection';

const router = Router();

// 验证 schema
const createRegionSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(255).optional(),
  sort_order: z.number().int().optional(),
});

const updateRegionSchema = createRegionSchema.partial();

const createProvinceSchema = z.object({
  name: z.string().min(1).max(100),
  pinyin: z.string().max(100).optional(),
  type: z.enum(['domestic', 'overseas']).default('domestic'),
  region_id: z.string().uuid().nullable().optional(),
  sort_order: z.number().int().optional(),
});

const updateProvinceSchema = createProvinceSchema.partial();

// ==================== 区域 API ====================

/**
 * GET /api/regions
 * 获取所有区域
 */
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const regions = await db('regions')
      .where('is_active', true)
      .orderBy('sort_order', 'asc')
      .orderBy('name', 'asc');

    res.json({ regions });
  } catch (error: any) {
    logger.error('Get regions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/regions/:id
 * 获取区域详情
 */
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const region = await db('regions').where('id', req.params.id).first();

    if (!region) {
      return res.status(404).json({ error: 'Region not found' });
    }

    res.json({ region });
  } catch (error: any) {
    logger.error('Get region error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/regions
 * 创建区域
 */
router.post('/', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createRegionSchema.parse(req.body);

    // 检查名称是否重复
    const existing = await db('regions').where('name', data.name).first();
    if (existing) {
      return res.status(400).json({ error: '区域名称已存在' });
    }

    const id = uuidv4();
    await db('regions').insert({
      id,
      ...data,
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    });

    const region = await db('regions').where('id', id).first();
    res.status(201).json({ region });
  } catch (error: any) {
    logger.error('Create region error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/regions/:id
 * 更新区域
 */
router.put('/:id', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = updateRegionSchema.parse(req.body);

    // 检查名称是否重复（排除自己）
    if (data.name) {
      const existing = await db('regions')
        .where('name', data.name)
        .whereNot('id', req.params.id)
        .first();
      if (existing) {
        return res.status(400).json({ error: '区域名称已存在' });
      }
    }

    const updated = await db('regions')
      .where('id', req.params.id)
      .update({
        ...data,
        updated_at: new Date(),
      });

    if (!updated) {
      return res.status(404).json({ error: 'Region not found' });
    }

    const region = await db('regions').where('id', req.params.id).first();
    res.json({ region });
  } catch (error: any) {
    logger.error('Update region error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/regions/:id
 * 删除区域（软删除）
 */
router.delete('/:id', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    // 检查是否为系统区域（全部国家/省份）
    const region = await db('regions').where('id', req.params.id).first();
    if (region && region.name === '全部国家/省份') {
      return res.status(400).json({ error: '系统区域不可删除' });
    }

    // 检查是否有省份关联
    const linkedProvinces = await db('provinces')
      .where('region_id', req.params.id)
      .where('is_active', true)
      .count('* as count')
      .first();

    if (linkedProvinces && Number(linkedProvinces.count) > 0) {
      return res.status(400).json({ error: '该区域下还有省份，无法删除' });
    }

    const updated = await db('regions')
      .where('id', req.params.id)
      .update({
        is_active: false,
        updated_at: new Date(),
      });

    if (!updated) {
      return res.status(404).json({ error: 'Region not found' });
    }

    res.status(204).send();
  } catch (error: any) {
    logger.error('Delete region error:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/regions/:id/provinces
 * 获取区域下的省份
 */
router.get('/:id/provinces', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const provinces = await db('provinces')
      .where('region_id', req.params.id)
      .where('is_active', true)
      .orderBy('sort_order', 'asc')
      .orderBy('name', 'asc');

    res.json({ provinces });
  } catch (error: any) {
    logger.error('Get region provinces error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
