import { Router, Response } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { authenticateToken, authorize } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';
import { logger } from '../app';
import db from '../database/connection';

const router = Router();

// 验证 schema
const createProvinceSchema = z.object({
  name: z.string().min(1).max(100),
  pinyin: z.string().max(100).optional(),
  type: z.enum(['domestic', 'overseas']).default('domestic'),
  region_id: z.string().uuid().nullable().optional(),
  sort_order: z.number().int().optional(),
});

const updateProvinceSchema = createProvinceSchema.partial();

/**
 * GET /api/provinces
 * 获取所有省份
 */
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { type, region_id, search } = req.query;

    let query = db('provinces')
      .leftJoin('regions', 'provinces.region_id', 'regions.id')
      .select(
        'provinces.*',
        'regions.name as region_name'
      )
      .where('provinces.is_active', true);

    if (type) {
      query = query.where('provinces.type', type);
    }

    if (region_id) {
      query = query.where('provinces.region_id', region_id);
    }

    if (search) {
      const searchStr = String(search).toLowerCase();
      query = query.where(function() {
        this.where('provinces.name', 'like', `%${searchStr}%`)
          .orWhere('provinces.pinyin', 'like', `%${searchStr}%`);
      });
    }

    const provinces = await query
      .orderBy('provinces.type', 'asc')
      .orderBy('provinces.sort_order', 'asc')
      .orderBy('provinces.name', 'asc');

    res.json({ provinces });
  } catch (error: any) {
    logger.error('Get provinces error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/provinces/mapping
 * 获取省份-区域映射（用于前端联动）
 */
router.get('/mapping', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const provinces = await db('provinces')
      .leftJoin('regions', 'provinces.region_id', 'regions.id')
      .select(
        'provinces.name as province',
        'provinces.type',
        'provinces.pinyin',
        'regions.name as region'
      )
      .where('provinces.is_active', true)
      .orderBy('provinces.type', 'asc')
      .orderBy('provinces.sort_order', 'asc');

    // 构建映射对象
    const mapping: Record<string, string> = {};
    provinces.forEach((p: any) => {
      if (p.region) {
        mapping[p.province] = p.region;
      }
    });

    // 分类返回
    const domestic = provinces.filter((p: any) => p.type === 'domestic');
    const overseas = provinces.filter((p: any) => p.type === 'overseas');

    res.json({
      mapping,
      domestic,
      overseas,
    });
  } catch (error: any) {
    logger.error('Get province mapping error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/provinces/:id
 * 获取省份详情
 */
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const province = await db('provinces')
      .leftJoin('regions', 'provinces.region_id', 'regions.id')
      .select(
        'provinces.*',
        'regions.name as region_name'
      )
      .where('provinces.id', req.params.id)
      .first();

    if (!province) {
      return res.status(404).json({ error: 'Province not found' });
    }

    res.json({ province });
  } catch (error: any) {
    logger.error('Get province error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/provinces
 * 创建省份
 */
router.post('/', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createProvinceSchema.parse(req.body);

    // 检查名称是否重复（只检查活跃记录）
    const existing = await db('provinces').where('name', data.name).where('is_active', true).first();
    if (existing) {
      return res.status(400).json({ error: '省份/国家名称已存在' });
    }

    const id = uuidv4();
    await db('provinces').insert({
      id,
      ...data,
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    });

    const province = await db('provinces')
      .leftJoin('regions', 'provinces.region_id', 'regions.id')
      .select('provinces.*', 'regions.name as region_name')
      .where('provinces.id', id)
      .first();

    res.status(201).json({ province });
  } catch (error: any) {
    logger.error('Create province error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/provinces/:id
 * 更新省份
 */
router.put('/:id', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = updateProvinceSchema.parse(req.body);

    // 检查名称是否重复（排除自己，只检查活跃记录）
    if (data.name) {
      const existing = await db('provinces')
        .where('name', data.name)
        .where('is_active', true)
        .whereNot('id', req.params.id)
        .first();
      if (existing) {
        return res.status(400).json({ error: '省份/国家名称已存在' });
      }
    }

    const updated = await db('provinces')
      .where('id', req.params.id)
      .update({
        ...data,
        updated_at: new Date(),
      });

    if (!updated) {
      return res.status(404).json({ error: 'Province not found' });
    }

    const province = await db('provinces')
      .leftJoin('regions', 'provinces.region_id', 'regions.id')
      .select('provinces.*', 'regions.name as region_name')
      .where('provinces.id', req.params.id)
      .first();

    res.json({ province });
  } catch (error: any) {
    logger.error('Update province error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/provinces/:id
 * 删除省份（硬删除）
 */
router.delete('/:id', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    // 检查是否有医院使用该省份
    const province = await db('provinces').where('id', req.params.id).first();
    if (province) {
      const linkedHospitals = await db('hospitals')
        .where('province', province.name)
        .count('* as count')
        .first();

      if (linkedHospitals && Number(linkedHospitals.count) > 0) {
        return res.status(400).json({ error: '该省份下还有医院，无法删除' });
      }
    }

    const deleted = await db('provinces')
      .where('id', req.params.id)
      .delete();

    if (!deleted) {
      return res.status(404).json({ error: 'Province not found' });
    }

    res.status(204).send();
  } catch (error: any) {
    logger.error('Delete province error:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/provinces/reorder
 * 重新排序所有省份（修复重复排序号）
 */
router.post('/reorder', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    // 获取所有活跃的省份，按类型和名称排序
    const provinces = await db('provinces')
      .where('is_active', true)
      .orderBy('type', 'asc')
      .orderBy('name', 'asc');

    // 分别为国内和海外重新排序
    const domestic = provinces.filter((p: any) => p.type === 'domestic');
    const overseas = provinces.filter((p: any) => p.type === 'overseas');

    // 更新国内省份排序号（1-N）
    for (let i = 0; i < domestic.length; i++) {
      await db('provinces')
        .where('id', domestic[i].id)
        .update({ sort_order: i + 1, updated_at: new Date() });
    }

    // 更新海外国家排序号（1001-N）
    for (let i = 0; i < overseas.length; i++) {
      await db('provinces')
        .where('id', overseas[i].id)
        .update({ sort_order: 1001 + i, updated_at: new Date() });
    }

    logger.info(`Reordered ${domestic.length} domestic provinces and ${overseas.length} overseas countries`);
    res.json({
      message: '排序完成',
      domestic_count: domestic.length,
      overseas_count: overseas.length
    });
  } catch (error: any) {
    logger.error('Reorder provinces error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
