import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, authorize } from '../middleware/auth';
import { hospitalAccessMiddleware } from '../middleware/permissions';
import { bugService } from '../services/bugService';
import { AuthenticatedRequest, Bug } from '../types';
import { logger } from '../app';

const router = Router();

// 验证 schema
const createBugSchema = z.object({
  hospital_id: z.string().uuid(),
  module_id: z.string().uuid().optional(),
  module_name: z.string().optional(),
  title: z.string().min(1).max(500),
  description: z.string().optional(),
  priority: z.enum(['high', 'medium', 'low']),
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional(),
  assigned_to: z.string().uuid().optional(),
});

const updateBugSchema = createBugSchema.partial();

/**
 * GET /api/bugs
 * 获取缺陷列表
 */
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { hospital_id, module_id, status, priority, assigned_to, limit, offset } = req.query;

    const { bugs, total } = await bugService.getBugs({
      hospital_id: hospital_id as string,
      module_id: module_id as string,
      status: status as any,
      priority: priority as any,
      assigned_to: assigned_to as string,
      limit: limit ? parseInt(limit as string) : 50,
      offset: offset ? parseInt(offset as string) : 0,
    });

    res.json({
      data: bugs,
      total,
      limit: limit ? parseInt(limit as string) : 50,
      offset: offset ? parseInt(offset as string) : 0,
    });
  } catch (error: any) {
    logger.error('Get bugs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/hospitals/:hospitalId/bugs
 * 获取医院的缺陷
 */
router.get('/hospital/:hospitalId', authenticateToken, hospitalAccessMiddleware('hospitalId'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status, priority, assigned_to, limit, offset } = req.query;

    const { bugs, total } = await bugService.getBugs({
      hospital_id: req.params.hospitalId,
      status: status as any,
      priority: priority as any,
      assigned_to: assigned_to as string,
      limit: limit ? parseInt(limit as string) : 50,
      offset: offset ? parseInt(offset as string) : 0,
    });

    res.json({
      data: bugs,
      total,
      limit: limit ? parseInt(limit as string) : 50,
      offset: offset ? parseInt(offset as string) : 0,
    });
  } catch (error: any) {
    logger.error('Get hospital bugs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/bugs/:id
 * 获取缺陷详情
 */
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const bug = await bugService.getBugById(req.params.id);

    if (!bug) {
      return res.status(404).json({ error: 'Bug not found' });
    }

    res.json({ data: bug });
  } catch (error: any) {
    logger.error('Get bug error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/bugs
 * 创建缺陷
 */
router.post('/', authenticateToken, authorize(['admin', 'manager', 'csm']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createBugSchema.parse(req.body);

    const bug = await bugService.createBug({
      ...data,
      created_by: req.user?.id,
    } as Omit<Bug, 'id' | 'created_at' | 'updated_at'>);

    res.status(201).json({ data: bug });
  } catch (error: any) {
    logger.error('Create bug error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/bugs/:id
 * 更新缺陷
 */
router.put('/:id', authenticateToken, authorize(['admin', 'manager', 'csm']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = updateBugSchema.parse(req.body);

    const bug = await bugService.updateBug(req.params.id, data as Partial<Bug>);

    res.json({ data: bug });
  } catch (error: any) {
    logger.error('Update bug error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/bugs/:id
 * 删除缺陷
 */
router.delete('/:id', authenticateToken, authorize(['admin', 'manager']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    await bugService.deleteBug(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    logger.error('Delete bug error:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/hospitals/:hospitalId/bugs/stats
 * 获取医院的缺陷统计
 */
router.get('/hospital/:hospitalId/stats', authenticateToken, hospitalAccessMiddleware('hospitalId'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const stats = await bugService.getHospitalBugStats(req.params.hospitalId);
    res.json({ data: stats });
  } catch (error: any) {
    logger.error('Get bug stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/bugs/:id/assign
 * 分配缺陷
 */
router.put('/:id/assign', authenticateToken, authorize(['admin', 'manager']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { assigned_to } = req.body;

    if (!assigned_to) {
      return res.status(400).json({ error: 'assigned_to is required' });
    }

    const bug = await bugService.assignBug(req.params.id, assigned_to);

    res.json({ data: bug });
  } catch (error: any) {
    logger.error('Assign bug error:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/bugs/:id/status
 * 更新缺陷状态
 */
router.put('/:id/status', authenticateToken, authorize(['admin', 'manager', 'csm']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status } = req.body;

    if (!['open', 'in_progress', 'resolved', 'closed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const bug = await bugService.updateBugStatus(req.params.id, status);

    res.json({ data: bug });
  } catch (error: any) {
    logger.error('Update bug status error:', error);
    res.status(400).json({ error: error.message });
  }
});

export default router;
