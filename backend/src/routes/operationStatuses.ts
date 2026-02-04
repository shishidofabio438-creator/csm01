import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticateToken } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';
import { logger } from '../app';
import { operationStatusRepository } from '../repositories/OperationStatusRepository';

const router = Router();

// 验证 schema
const createStatusSchema = z.object({
  label: z.string().min(1).max(100),
  color: z.string().min(1),
  colorKey: z.string().min(1),
});

const updateStatusSchema = z.object({
  label: z.string().min(1).max(100).optional(),
  color: z.string().optional(),
  colorKey: z.string().optional(),
});

/**
 * GET /api/operation-statuses
 * 获取所有运营状态
 */
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const statuses = await operationStatusRepository.getAllStatuses();

    // 获取每个状态的使用数量
    const statusesWithUsage = await Promise.all(
      statuses.map(async (status) => {
        const usageCount = await operationStatusRepository.getUsageCount(status.id);
        return {
          ...status,
          usageCount,
        };
      })
    );

    res.json({ statuses: statusesWithUsage });
  } catch (error: any) {
    logger.error('Get operation statuses error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/operation-statuses/:id
 * 获取单个运营状态
 */
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const status = await operationStatusRepository.findById(id);

    if (!status) {
      return res.status(404).json({ error: '状态不存在' });
    }

    const usageCount = await operationStatusRepository.getUsageCount(id);
    res.json({ status: { ...status, usageCount } });
  } catch (error: any) {
    logger.error('Get operation status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/operation-statuses
 * 创建运营状态
 */
router.post('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const validation = createStatusSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ error: validation.error.errors[0].message });
    }

    const { label, color, colorKey } = validation.data;

    // 检查名称是否重复
    const existing = await operationStatusRepository.findByValue(label);
    if (existing) {
      return res.status(400).json({ error: '该状态名称已存在' });
    }

    const status = await operationStatusRepository.createStatus({
      value: label,
      label,
      color,
      color_key: colorKey,
    });

    logger.info(`Operation status created: ${label}`);
    res.status(201).json({ status });
  } catch (error: any) {
    logger.error('Create operation status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/operation-statuses/:id
 * 更新运营状态
 */
router.put('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const validation = updateStatusSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ error: validation.error.errors[0].message });
    }

    const existingStatus = await operationStatusRepository.findById(id);
    if (!existingStatus) {
      return res.status(404).json({ error: '状态不存在' });
    }

    const { label, color, colorKey } = validation.data;

    // 如果修改名称，检查是否重复
    if (label && label !== existingStatus.label) {
      const duplicate = await operationStatusRepository.findByValue(label);
      if (duplicate) {
        return res.status(400).json({ error: '该状态名称已存在' });
      }
    }

    const updateData: any = {};
    if (label) updateData.label = label;
    if (color) updateData.color = color;
    if (colorKey) updateData.color_key = colorKey;

    const status = await operationStatusRepository.updateStatus(id, updateData);

    logger.info(`Operation status updated: ${status.label}`);
    res.json({ status });
  } catch (error: any) {
    logger.error('Update operation status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/operation-statuses/:id
 * 删除运营状态
 */
router.delete('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;

    const result = await operationStatusRepository.deleteStatus(id);

    if (!result.success) {
      return res.status(400).json({ error: result.message });
    }

    logger.info(`Operation status deleted: ${id}`);
    res.json({ message: '删除成功' });
  } catch (error: any) {
    logger.error('Delete operation status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
