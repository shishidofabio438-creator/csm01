import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, authorize } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';
import { logger } from '../app';
import db from '../database/connection';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// 验证 schema
const createStatusSchema = z.object({
  value: z.string().min(1).max(100),
  label: z.string().min(1).max(100),
  color: z.string().min(1),
  colorKey: z.string().min(1),
  category: z.enum(['operating', 'scheduled', 'paused', 'rejected']),
});

const updateStatusSchema = z.object({
  label: z.string().min(1).max(100).optional(),
  color: z.string().optional(),
  colorKey: z.string().optional(),
  category: z.enum(['operating', 'scheduled', 'paused', 'rejected']).optional(),
  sortOrder: z.number().int().optional(),
});

/**
 * GET /api/module-statuses
 * 获取所有模块状态（从 operation_statuses 表获取）
 */
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const statuses = await db('operation_statuses')
      .select('*')
      .orderBy('sort_order', 'asc');

    // 转换为前端格式
    const formattedStatuses = statuses.map((s: any) => ({
      id: s.id,
      value: s.value,
      label: s.label,
      color: s.color,
      colorKey: s.color_key,
      category: s.category || 'operating', // operation_statuses 可能没有 category 字段，提供默认值
      isSystem: s.is_system,
      sortOrder: s.sort_order,
      createdAt: s.created_at,
      updatedAt: s.updated_at,
    }));

    res.json({ statuses: formattedStatuses });
  } catch (error: any) {
    logger.error('Get module statuses error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/module-statuses
 * 创建新的模块状态（仅管理员）
 */
router.post('/', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createStatusSchema.parse(req.body);

    // 检查是否已存在
    const existing = await db('operation_statuses').where('value', data.value).first();
    if (existing) {
      return res.status(400).json({ error: '该状态值已存在' });
    }

    // 获取最大排序号
    const maxOrder = await db('operation_statuses').max('sort_order as max').first();
    const sortOrder = (maxOrder?.max || 0) + 1;

    const newStatus = {
      id: uuidv4(),
      value: data.value,
      label: data.label,
      color: data.color,
      color_key: data.colorKey,
      category: data.category,
      is_system: false,
      sort_order: sortOrder,
    };

    await db('operation_statuses').insert(newStatus);

    res.status(201).json({
      data: {
        id: newStatus.id,
        value: newStatus.value,
        label: newStatus.label,
        color: newStatus.color,
        colorKey: newStatus.color_key,
        category: newStatus.category,
        isSystem: newStatus.is_system,
        sortOrder: newStatus.sort_order,
      }
    });
  } catch (error: any) {
    logger.error('Create module status error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/module-statuses/:id
 * 更新模块状态（仅管理员）
 */
router.put('/:id', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const data = updateStatusSchema.parse(req.body);

    const existing = await db('operation_statuses').where('id', id).first();
    if (!existing) {
      return res.status(404).json({ error: '状态不存在' });
    }

    const updateData: any = { updated_at: new Date() };
    if (data.label) updateData.label = data.label;
    if (data.color) updateData.color = data.color;
    if (data.colorKey) updateData.color_key = data.colorKey;
    if (data.category) updateData.category = data.category;
    if (data.sortOrder !== undefined) updateData.sort_order = data.sortOrder;

    await db('operation_statuses').where('id', id).update(updateData);

    const updated = await db('operation_statuses').where('id', id).first();

    res.json({
      data: {
        id: updated.id,
        value: updated.value,
        label: updated.label,
        color: updated.color,
        colorKey: updated.color_key,
        category: updated.category,
        isSystem: updated.is_system,
        sortOrder: updated.sort_order,
      }
    });
  } catch (error: any) {
    logger.error('Update module status error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/module-statuses/:id
 * 删除模块状态（仅管理员，系统状态不可删除）
 */
router.delete('/:id', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;

    const existing = await db('operation_statuses').where('id', id).first();
    if (!existing) {
      return res.status(404).json({ error: '状态不存在' });
    }

    if (existing.is_system) {
      return res.status(400).json({ error: '系统预置状态不可删除' });
    }

    // 检查是否有模块在使用该状态
    const usageCount = await db('modules').where('status', existing.value).count('* as count').first();
    if (usageCount && Number(usageCount.count) > 0) {
      return res.status(400).json({ error: `该状态正在被 ${usageCount.count} 个模块使用，无法删除` });
    }

    await db('operation_statuses').where('id', id).delete();

    res.status(204).send();
  } catch (error: any) {
    logger.error('Delete module status error:', error);
    res.status(400).json({ error: error.message });
  }
});

export default router;
