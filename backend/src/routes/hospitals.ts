import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, authorize } from '../middleware/auth';
import { hospitalAccessMiddleware } from '../middleware/permissions';
import { hospitalService } from '../services/hospitalService';
import { healthScoreService } from '../services/healthScoreService';
import { AuthenticatedRequest, Hospital } from '../types';
import { logger } from '../app';
import { validatePaginationParams, validateSearchString } from '../utils/validation';

const router = Router();

// 验证 schema
const createHospitalSchema = z.object({
  name: z.string().min(1),
  province: z.string().min(1),
  region: z.string().min(1),
  manager_id: z.string().uuid().nullable().optional(),
  health_level: z.enum(['green', 'yellow', 'red']).optional(),
  operation_status: z.string().optional(),
  launch_date: z.string().nullable().optional(),
});

const updateHospitalSchema = createHospitalSchema.partial();

/**
 * GET /api/hospitals/stats/overview
 * 获取医院统计信息
 * 注意：此路由必须在 /:id 之前定义
 */
router.get('/stats/overview', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const stats = await hospitalService.getHospitalStats();
    res.json({ data: stats });
  } catch (error: any) {
    logger.error('Get hospital stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/hospitals/with-modules
 * 获取医院列表（包含模块信息）
 * 注意：此路由必须在 /:id 之前定义
 */
router.get('/with-modules', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { region, province, health_level, status, acceptance_status, search, manager_id, limit, offset } = req.query;

    // 根据用户角色过滤
    let filterRegion = region as string | undefined;
    let filterManagerId = manager_id as string | undefined;

    if (req.user.roles?.some((r: any) => r.name === 'manager') && req.user.region) {
      filterRegion = req.user.region;
    } else if (req.user.roles?.some((r: any) => r.name === 'csm')) {
      filterManagerId = req.user.id;
    }

    const { limit: validLimit, offset: validOffset } = validatePaginationParams(limit as string | undefined, offset as string | undefined);
    const validSearch = validateSearchString(search as string);

    const { hospitals, total } = await hospitalService.getHospitalsWithModules({
      region: filterRegion,
      province: province as string,
      health_level: health_level as any,
      status: status as string,
      acceptance_status: acceptance_status as string,
      search: validSearch || undefined,
      manager_id: filterManagerId,
      limit: validLimit,
      offset: validOffset,
    });

    res.json({
      data: hospitals,
      total,
      limit: validLimit,
      offset: validOffset,
    });
  } catch (error: any) {
    logger.error('Get hospitals with modules error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/hospitals
 * 获取医院列表
 */
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { region, province, health_level, search, limit, offset } = req.query;

    // 根据用户角色过滤
    let filterRegion = region as string | undefined;
    if (req.user.roles?.some((r: any) => r.name === 'manager') && req.user.region) {
      filterRegion = req.user.region;
    }

    const { limit: validLimit, offset: validOffset } = validatePaginationParams(limit as string | undefined, offset as string | undefined);
    const validSearch = validateSearchString(search as string);

    const { hospitals, total } = await hospitalService.getHospitals({
      region: filterRegion,
      province: province as string,
      health_level: health_level as any,
      search: validSearch || undefined,
      limit: validLimit,
      offset: validOffset,
    });

    res.json({
      data: hospitals,
      total,
      limit: validLimit,
      offset: validOffset,
    });
  } catch (error: any) {
    logger.error('Get hospitals error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/hospitals/:id
 * 获取医院详情
 */
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const hospital = await hospitalService.getHospitalById(req.params.id);

    if (!hospital) {
      return res.status(404).json({ error: 'Hospital not found' });
    }

    res.json({ data: hospital });
  } catch (error: any) {
    logger.error('Get hospital error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/hospitals
 * 创建医院
 */
router.post('/', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createHospitalSchema.parse(req.body);

    const hospital = await hospitalService.createHospital(data as Omit<Hospital, 'id' | 'created_at' | 'updated_at'>);

    res.status(201).json({ data: hospital });
  } catch (error: any) {
    logger.error('Create hospital error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/hospitals/:id
 * 更新医院
 */
router.put('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    // 检查权限：admin 可以更新所有字段，manager/csm 只能更新部分字段
    const isAdmin = req.user?.roles?.some((r: any) => r === 'admin' || r.name === 'admin');

    logger.info('Update hospital request:', {
      id: req.params.id,
      body: req.body,
      user: req.user?.username,
      roles: req.user?.roles,
      isAdmin
    });

    const data = updateHospitalSchema.parse(req.body);
    logger.info('Validated data:', data);

    const hospital = await hospitalService.updateHospital(req.params.id, data as Partial<Hospital>);

    res.json({ data: hospital });
  } catch (error: any) {
    logger.error('Update hospital error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/hospitals/:id/health-score
 * 获取医院健康度详情
 */
router.get('/:id/health-score', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const healthData = await healthScoreService.calculateHospitalHealth(req.params.id);
    res.json({ data: healthData });
  } catch (error: any) {
    logger.error('Get hospital health score error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/hospitals/health/update-all
 * 批量更新所有医院的健康度
 */
router.post('/health/update-all', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await healthScoreService.updateAllHospitalsHealth();
    res.json({
      message: 'Health scores updated successfully',
      data: result
    });
  } catch (error: any) {
    logger.error('Update all hospitals health error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/hospitals/:id
 * 删除医院
 */
router.delete('/:id', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    await hospitalService.deleteHospital(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    logger.error('Delete hospital error:', error);
    res.status(400).json({ error: error.message });
  }
});

export default router;
