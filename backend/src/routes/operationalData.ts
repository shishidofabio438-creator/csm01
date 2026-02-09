import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, authorize } from '../middleware/auth';
import { hospitalAccessMiddleware } from '../middleware/permissions';
import { operationalDataService } from '../services/operationalDataService';
import { AuthenticatedRequest, OperationalData } from '../types';
import { logger } from '../app';
import { validatePaginationParams, isValidDateRange } from '../utils/validation';

const router = Router();

// 验证 schema
const createOperationalDataSchema = z.object({
  module_id: z.string().uuid(),
  hospital_id: z.string().uuid(),
  date: z.string().date(),
  yesterday_usage: z.number().int().nonnegative(),
  last_week_usage: z.number().int().nonnegative(),
});

const batchImportSchema = z.array(createOperationalDataSchema);

/**
 * GET /api/operational-data
 * 获取运营数据
 */
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { module_id, hospital_id, start_date, end_date, limit, offset } = req.query;

    const { limit: validLimit, offset: validOffset } = validatePaginationParams(limit as string | undefined, offset as string | undefined);

    // 验证日期范围
    if (start_date && end_date && typeof start_date === 'string' && typeof end_date === 'string') {
      if (!isValidDateRange(start_date, end_date)) {
        return res.status(400).json({ error: 'Invalid date range' });
      }
    }

    const { data, total } = await operationalDataService.getOperationalData({
      module_id: module_id as string,
      hospital_id: hospital_id as string,
      start_date: start_date as string,
      end_date: end_date as string,
      limit: validLimit,
      offset: validOffset,
    });

    res.json({
      data,
      total,
      limit: validLimit,
      offset: validOffset,
    });
  } catch (error: any) {
    logger.error('Get operational data error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/modules/:moduleId/operational-data
 * 获取模块的运营数据
 */
router.get('/module/:moduleId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { start_date, end_date, limit, offset } = req.query;

    const { limit: validLimit, offset: validOffset } = validatePaginationParams(limit as string | undefined, offset as string | undefined);

    // 验证日期范围
    if (start_date && end_date && typeof start_date === 'string' && typeof end_date === 'string') {
      if (!isValidDateRange(start_date, end_date)) {
        return res.status(400).json({ error: 'Invalid date range' });
      }
    }

    const { data, total } = await operationalDataService.getModuleOperationalData(req.params.moduleId, {
      start_date: start_date as string,
      end_date: end_date as string,
      limit: validLimit,
      offset: validOffset,
    });

    res.json({
      data,
      total,
      limit: validLimit,
      offset: validOffset,
    });
  } catch (error: any) {
    logger.error('Get module operational data error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/operational-data
 * 创建或更新运营数据
 */
router.post('/', authenticateToken, authorize(['admin', 'manager', 'csm']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createOperationalDataSchema.parse(req.body);

    const result = await operationalDataService.upsertOperationalData(data as unknown as Omit<OperationalData, 'id' | 'created_at' | 'updated_at'>);

    res.status(201).json({ data: result });
  } catch (error: any) {
    logger.error('Create operational data error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/operational-data/batch
 * 批量导入运营数据
 */
router.post('/batch', authenticateToken, authorize(['admin', 'manager', 'csm']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const dataList = batchImportSchema.parse(req.body);

    const result = await operationalDataService.batchImportOperationalData(
      dataList as unknown as Omit<OperationalData, 'id' | 'created_at' | 'updated_at'>[]
    );

    res.status(201).json(result);
  } catch (error: any) {
    logger.error('Batch import operational data error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/operational-data/:id
 * 删除运营数据
 */
router.delete('/:id', authenticateToken, authorize(['admin', 'manager']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    await operationalDataService.deleteOperationalData(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    logger.error('Delete operational data error:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/modules/:moduleId/stats
 * 获取模块的运营数据统计
 */
router.get('/module/:moduleId/stats', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const stats = await operationalDataService.getModuleStats(req.params.moduleId);
    res.json({ data: stats });
  } catch (error: any) {
    logger.error('Get module stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
