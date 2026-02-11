import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, authorize } from '../middleware/auth';
import { hospitalAccessMiddleware } from '../middleware/permissions';
import { moduleOperationalService } from '../services/moduleOperationalService';
import { AuthenticatedRequest } from '../types';
import { logger } from '../app';

const router = Router();

// 验证 schema
const baselineSchema = z.object({
  daily_registration: z.number().int().nonnegative(),
  weekly_registration: z.number().int().nonnegative().optional(),
  monthly_registration: z.number().int().nonnegative().optional(),
});

const weeklyDataSchema = z.object({
  year: z.number().int().min(2020).max(2100),
  week_number: z.number().int().min(1).max(53),
  department_clicks: z.number().int().nonnegative().optional(),
  usage_rate: z.number().min(0).max(100).optional(),
  inquiry_count: z.number().int().nonnegative().optional(),
  fill_rate: z.number().min(0).max(100).optional(),
  completed_count: z.number().int().nonnegative().optional(),
  completion_rate: z.number().min(0).max(100).optional(),
});

/**
 * GET /api/v1/hospitals/:hospitalId/modules/:moduleName/baseline
 * 获取医院模块的基线数据
 */
router.get(
  '/hospitals/:hospitalId/modules/:moduleName/baseline',
  authenticateToken,
  hospitalAccessMiddleware('hospitalId'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { hospitalId, moduleName } = req.params;
      const baseline = await moduleOperationalService.getBaseline(hospitalId, decodeURIComponent(moduleName));

      if (!baseline) {
        return res.json({ data: null, initialized: false });
      }

      res.json({ data: baseline, initialized: true });
    } catch (error: any) {
      logger.error('Get baseline error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

/**
 * POST /api/v1/hospitals/:hospitalId/modules/:moduleName/baseline
 * 创建或更新基线数据
 */
router.post(
  '/hospitals/:hospitalId/modules/:moduleName/baseline',
  authenticateToken,
  authorize(['admin', 'manager', 'csm']),
  hospitalAccessMiddleware('hospitalId'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { hospitalId, moduleName } = req.params;
      const data = baselineSchema.parse(req.body);

      const baseline = await moduleOperationalService.upsertBaseline({
        hospital_id: hospitalId,
        module_name: decodeURIComponent(moduleName),
        ...data,
      });

      res.status(201).json({ data: baseline });
    } catch (error: any) {
      logger.error('Upsert baseline error:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Validation failed', details: error.errors });
      }
      res.status(400).json({ error: error.message });
    }
  }
);

/**
 * GET /api/v1/hospitals/:hospitalId/modules/:moduleName/weekly-data
 * 获取周运营数据列表
 */
router.get(
  '/hospitals/:hospitalId/modules/:moduleName/weekly-data',
  authenticateToken,
  hospitalAccessMiddleware('hospitalId'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { hospitalId, moduleName } = req.params;
      const { year, week_number, limit, offset } = req.query;

      const { data, total } = await moduleOperationalService.getWeeklyData(
        hospitalId,
        decodeURIComponent(moduleName),
        {
          year: year ? parseInt(year as string) : undefined,
          week_number: week_number ? parseInt(week_number as string) : undefined,
          limit: limit ? parseInt(limit as string) : 50,
          offset: offset ? parseInt(offset as string) : 0,
        }
      );

      res.json({
        data,
        total,
        limit: limit ? parseInt(limit as string) : 50,
        offset: offset ? parseInt(offset as string) : 0,
      });
    } catch (error: any) {
      logger.error('Get weekly data error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

/**
 * POST /api/v1/hospitals/:hospitalId/modules/:moduleName/weekly-data
 * 创建或更新周运营数据
 */
router.post(
  '/hospitals/:hospitalId/modules/:moduleName/weekly-data',
  authenticateToken,
  authorize(['admin', 'manager', 'csm']),
  hospitalAccessMiddleware('hospitalId'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { hospitalId, moduleName } = req.params;
      const data = weeklyDataSchema.parse(req.body);

      const weeklyData = await moduleOperationalService.upsertWeeklyData({
        hospital_id: hospitalId,
        module_name: decodeURIComponent(moduleName),
        ...data,
        created_by: req.user?.id,
      });

      res.status(201).json({ data: weeklyData });
    } catch (error: any) {
      logger.error('Upsert weekly data error:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Validation failed', details: error.errors });
      }
      res.status(400).json({ error: error.message });
    }
  }
);

/**
 * DELETE /api/v1/hospitals/:hospitalId/modules/:moduleName/weekly-data/:id
 * 删除周运营数据
 */
router.delete(
  '/hospitals/:hospitalId/modules/:moduleName/weekly-data/:id',
  authenticateToken,
  authorize(['admin', 'manager', 'csm']),
  hospitalAccessMiddleware('hospitalId'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      await moduleOperationalService.deleteWeeklyData(id);
      res.status(204).send();
    } catch (error: any) {
      logger.error('Delete weekly data error:', error);
      res.status(400).json({ error: error.message });
    }
  }
);

/**
 * GET /api/v1/hospitals/:hospitalId/modules/:moduleName/stats
 * 获取模块统计数据
 */
router.get(
  '/hospitals/:hospitalId/modules/:moduleName/stats',
  authenticateToken,
  hospitalAccessMiddleware('hospitalId'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { hospitalId, moduleName } = req.params;
      const stats = await moduleOperationalService.getModuleStats(
        hospitalId,
        decodeURIComponent(moduleName)
      );
      res.json({ data: stats });
    } catch (error: any) {
      logger.error('Get module stats error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

/**
 * GET /api/v1/hospitals/:hospitalId/baselines
 * 获取医院所有模块的基线数据
 */
router.get(
  '/hospitals/:hospitalId/baselines',
  authenticateToken,
  hospitalAccessMiddleware('hospitalId'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { hospitalId } = req.params;
      const baselines = await moduleOperationalService.getAllBaselines(hospitalId);
      res.json({ data: baselines });
    } catch (error: any) {
      logger.error('Get all baselines error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

/**
 * GET /api/v1/weekly-data
 * 获取所有周运营数据（用于运营数据看板）
 */
router.get(
  '/weekly-data',
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { hospital_id, module_name, year, week_number, limit, offset } = req.query;

      const { data, total } = await moduleOperationalService.getAllWeeklyData({
        hospital_id: hospital_id as string,
        module_name: module_name as string,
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
      logger.error('Get all weekly data error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;
