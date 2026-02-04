import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, authorize } from '../middleware/auth';
import { hospitalAccessMiddleware, checkHospitalAccess } from '../middleware/permissions';
import { moduleService } from '../services/moduleService';
import { AuthenticatedRequest, Module } from '../types';
import { logger } from '../app';
import { validatePaginationParams, isValidUUID } from '../utils/validation';

const router = Router();

// 验证 schema
const createModuleSchema = z.object({
  hospital_id: z.string().uuid(),
  name: z.string().min(1),
  status: z.enum([
    '运营中', '试运营', '运营调试', '期初排查', '实施交付',
    '暂停', '挂起', '运营回复-回复商务', '运营回复-回复实施', '已立项'
  ]),
  reject_reason: z.string().optional(),
  start_date: z.string().datetime(),
  acceptance_status: z.enum(['accepted', 'pending', 'not_started']).optional(),
});

const updateModuleSchema = createModuleSchema.partial();

/**
 * GET /api/modules
 * 获取所有模块（管理员）
 */
router.get('/', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { hospital_id, status, acceptance_status, limit, offset } = req.query;

    if (!hospital_id || typeof hospital_id !== 'string' || !isValidUUID(hospital_id)) {
      return res.status(400).json({ error: 'Invalid hospital_id' });
    }

    // 验证管理员是否有权访问该医院
    await checkHospitalAccess(req, res, () => {}, hospital_id);
    if (res.headersSent) {
      return; // 如果已发送响应，则返回
    }

    const { limit: validLimit, offset: validOffset } = validatePaginationParams(limit, offset);

    const { modules, total } = await moduleService.getModulesByHospital(hospital_id, {
      status: status as any,
      acceptance_status: acceptance_status as any,
      limit: validLimit,
      offset: validOffset,
    });

    res.json({
      data: modules,
      total,
      limit: validLimit,
      offset: validOffset,
    });
  } catch (error: any) {
    logger.error('Get modules error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/hospitals/:hospitalId/modules
 * 获取医院的模块
 */
router.get('/hospital/:hospitalId', authenticateToken, hospitalAccessMiddleware('hospitalId'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status, acceptance_status, limit, offset } = req.query;

    const { limit: validLimit, offset: validOffset } = validatePaginationParams(limit, offset);

    const { modules, total } = await moduleService.getModulesByHospital(req.params.hospitalId, {
      status: status as any,
      acceptance_status: acceptance_status as any,
      limit: validLimit,
      offset: validOffset,
    });

    res.json({
      data: modules,
      total,
      limit: validLimit,
      offset: validOffset,
    });
  } catch (error: any) {
    logger.error('Get hospital modules error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/modules/:id
 * 获取模块详情
 */
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const module = await moduleService.getModuleById(req.params.id);

    if (!module) {
      return res.status(404).json({ error: 'Module not found' });
    }

    res.json({ data: module });
  } catch (error: any) {
    logger.error('Get module error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/modules
 * 创建模块
 */
router.post('/', authenticateToken, authorize(['admin', 'manager', 'csm']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createModuleSchema.parse(req.body);

    const module = await moduleService.createModule(data as unknown as Omit<Module, 'id' | 'created_at' | 'updated_at'>);

    res.status(201).json({ data: module });
  } catch (error: any) {
    logger.error('Create module error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/modules/:id
 * 更新模块
 */
router.put('/:id', authenticateToken, authorize(['admin', 'manager', 'csm']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = updateModuleSchema.parse(req.body);

    const module = await moduleService.updateModule(req.params.id, data as Partial<Module>);

    res.json({ data: module });
  } catch (error: any) {
    logger.error('Update module error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/modules/:id
 * 删除模块
 */
router.delete('/:id', authenticateToken, authorize(['admin', 'manager']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    await moduleService.deleteModule(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    logger.error('Delete module error:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/modules/hospital/:hospitalId/stats
 * 获取医院模块的验收状态统计
 */
router.get('/hospital/:hospitalId/stats', authenticateToken, hospitalAccessMiddleware('hospitalId'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const stats = await moduleService.getAcceptanceStats(req.params.hospitalId);
    res.json({ data: stats });
  } catch (error: any) {
    logger.error('Get module stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
