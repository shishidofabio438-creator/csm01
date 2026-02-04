import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, authorize } from '../middleware/auth';
import { hospitalAccessMiddleware } from '../middleware/permissions';
import { timeStatisticsService } from '../services/timeStatisticsService';
import { AuthenticatedRequest, TimeStatistics } from '../types';
import { logger } from '../app';

const router = Router();

// 验证 schema
const createTimeStatisticsSchema = z.object({
  hospital_id: z.string().uuid(),
  module_id: z.string().uuid().optional(),
  year: z.number().int().min(2000).max(2100),
  week_number: z.number().int().min(1).max(53),
  time_spent_hours: z.number().nonnegative(),
  description: z.string().optional(),
});

const batchImportSchema = z.array(createTimeStatisticsSchema);

/**
 * GET /api/time-statistics
 * 获取时间统计数据
 */
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { hospital_id, module_id, year, week_number, limit, offset } = req.query;

    const { data, total } = await timeStatisticsService.getTimeStatistics({
      hospital_id: hospital_id as string,
      module_id: module_id as string,
      year: year ? parseInt(year as string) : undefined,
      week_number: week_number ? parseInt(week_number as string) : undefined,
      limit: limit ? parseInt(limit as string) : 100,
      offset: offset ? parseInt(offset as string) : 0,
    });

    res.json({
      data,
      total,
      limit: limit ? parseInt(limit as string) : 100,
      offset: offset ? parseInt(offset as string) : 0,
    });
  } catch (error: any) {
    logger.error('Get time statistics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/hospitals/:hospitalId/time-statistics
 * 获取医院的时间统计
 */
router.get('/hospital/:hospitalId', authenticateToken, hospitalAccessMiddleware('hospitalId'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { year, week_number, limit, offset } = req.query;

    const { data, total } = await timeStatisticsService.getHospitalTimeStatistics(req.params.hospitalId, {
      year: year ? parseInt(year as string) : undefined,
      week_number: week_number ? parseInt(week_number as string) : undefined,
      limit: limit ? parseInt(limit as string) : 100,
      offset: offset ? parseInt(offset as string) : 0,
    });

    res.json({
      data,
      total,
      limit: limit ? parseInt(limit as string) : 100,
      offset: offset ? parseInt(offset as string) : 0,
    });
  } catch (error: any) {
    logger.error('Get hospital time statistics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/time-statistics
 * 创建或更新时间统计
 */
router.post('/', authenticateToken, authorize(['admin', 'manager', 'csm']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createTimeStatisticsSchema.parse(req.body);

    const result = await timeStatisticsService.upsertTimeStatistics(data as Omit<TimeStatistics, 'id' | 'created_at' | 'updated_at'>);

    res.status(201).json({ data: result });
  } catch (error: any) {
    logger.error('Create time statistics error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/time-statistics/batch
 * 批量导入时间统计
 */
router.post('/batch', authenticateToken, authorize(['admin', 'manager', 'csm']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const dataList = batchImportSchema.parse(req.body);

    const result = await timeStatisticsService.batchImportTimeStatistics(
      dataList as Omit<TimeStatistics, 'id' | 'created_at' | 'updated_at'>[]
    );

    res.status(201).json(result);
  } catch (error: any) {
    logger.error('Batch import time statistics error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/time-statistics/:id
 * 删除时间统计
 */
router.delete('/:id', authenticateToken, authorize(['admin', 'manager']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    await timeStatisticsService.deleteTimeStatistics(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    logger.error('Delete time statistics error:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/hospitals/:hospitalId/time-statistics/summary/weekly
 * 获取医院的周统计汇总
 */
router.get('/hospital/:hospitalId/summary/weekly', authenticateToken, hospitalAccessMiddleware('hospitalId'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { year, week } = req.query;

    if (!year || !week) {
      return res.status(400).json({ error: 'year and week are required' });
    }

    const summary = await timeStatisticsService.getWeeklySummary(
      req.params.hospitalId,
      parseInt(year as string),
      parseInt(week as string)
    );

    res.json({ data: summary });
  } catch (error: any) {
    logger.error('Get weekly summary error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/hospitals/:hospitalId/time-statistics/summary/yearly
 * 获取医院的年度统计
 */
router.get('/hospital/:hospitalId/summary/yearly', authenticateToken, hospitalAccessMiddleware('hospitalId'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { year } = req.query;

    if (!year) {
      return res.status(400).json({ error: 'year is required' });
    }

    const summary = await timeStatisticsService.getYearlySummary(
      req.params.hospitalId,
      parseInt(year as string)
    );

    res.json({ data: summary });
  } catch (error: any) {
    logger.error('Get yearly summary error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
