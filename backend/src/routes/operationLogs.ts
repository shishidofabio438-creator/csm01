import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, authorize } from '../middleware/auth';
import { hospitalAccessMiddleware } from '../middleware/permissions';
import { operationLogService } from '../services/operationLogService';
import { AuthenticatedRequest, OperationLog } from '../types';
import { logger } from '../app';

const router = Router();

// 验证 schema
const createOperationLogSchema = z.object({
  hospital_id: z.string().uuid(),
  date: z.string().date(),
  content: z.string().min(1),
  operator_id: z.string().uuid().optional(),
});

/**
 * GET /api/hospitals/:hospitalId/operation-logs
 * 获取医院的运营日志
 */
router.get('/hospital/:hospitalId', authenticateToken, hospitalAccessMiddleware('hospitalId'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { start_date, end_date, limit, offset } = req.query;

    const { logs, total } = await operationLogService.getOperationLogs(req.params.hospitalId, {
      start_date: start_date as string,
      end_date: end_date as string,
      limit: limit ? parseInt(limit as string) : 50,
      offset: offset ? parseInt(offset as string) : 0,
    });

    res.json({
      data: logs,
      total,
      limit: limit ? parseInt(limit as string) : 50,
      offset: offset ? parseInt(offset as string) : 0,
    });
  } catch (error: any) {
    logger.error('Get operation logs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/hospitals/:hospitalId/operation-logs/recent
 * 获取医院的最近日志
 */
router.get('/hospital/:hospitalId/recent', authenticateToken, hospitalAccessMiddleware('hospitalId'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { days } = req.query;
    const daysNum = days ? parseInt(days as string) : 7;

    const logs = await operationLogService.getRecentLogs(req.params.hospitalId, daysNum);

    res.json({ data: logs });
  } catch (error: any) {
    logger.error('Get recent operation logs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/hospitals/:hospitalId/operation-logs
 * 创建运营日志
 */
router.post('/hospital/:hospitalId', authenticateToken, hospitalAccessMiddleware('hospitalId'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createOperationLogSchema.parse({
      ...req.body,
      hospital_id: req.params.hospitalId,
      operator_id: req.user?.id,
    });

    const log = await operationLogService.createOperationLog(data as unknown as Omit<OperationLog, 'id' | 'created_at'>);

    res.status(201).json({ data: log });
  } catch (error: any) {
    logger.error('Create operation log error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/operation-logs/:id
 * 删除运营日志
 */
router.delete('/:id', authenticateToken, authorize(['admin', 'manager']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    await operationLogService.deleteOperationLog(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    logger.error('Delete operation log error:', error);
    res.status(400).json({ error: error.message });
  }
});

export default router;
