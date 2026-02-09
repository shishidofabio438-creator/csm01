import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, authorize } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';
import { logger } from '../app';
import { hospitalBaselineService } from '../services/hospitalBaselineService';

const router = Router();

// 验证 schema
const createFieldConfigSchema = z.object({
  category: z.string().min(1),
  categoryLabel: z.string().min(1),
  fieldKey: z.string().min(1).max(100),
  fieldLabel: z.string().min(1).max(100),
  dataType: z.enum(['number', 'text', 'percentage', 'date']).optional(),
  unit: z.string().max(20).optional(),
  placeholder: z.string().max(200).optional(),
  description: z.string().max(500).optional(),
  isRequired: z.boolean().optional(),
});

const updateFieldConfigSchema = z.object({
  fieldLabel: z.string().min(1).max(100).optional(),
  dataType: z.enum(['number', 'text', 'percentage', 'date']).optional(),
  unit: z.string().max(20).optional(),
  placeholder: z.string().max(200).optional(),
  description: z.string().max(500).optional(),
  isRequired: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

const saveBaselineDataSchema = z.object({
  data: z.record(z.any()),
});

/**
 * GET /api/hospital-baseline/configs
 * 获取所有基线字段配置
 */
router.get('/configs', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const configs = await hospitalBaselineService.getFieldConfigs();
    res.json({ configs });
  } catch (error: any) {
    logger.error('Get baseline configs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/hospital-baseline/configs/grouped
 * 按分类获取基线字段配置
 */
router.get('/configs/grouped', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const grouped = await hospitalBaselineService.getFieldConfigsByCategory();
    res.json({ configs: grouped });
  } catch (error: any) {
    logger.error('Get grouped baseline configs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/hospital-baseline/configs
 * 创建基线字段配置（仅管理员）
 */
router.post('/configs', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createFieldConfigSchema.parse(req.body);
    const config = await hospitalBaselineService.createFieldConfig(data);
    res.status(201).json({ data: config });
  } catch (error: any) {
    logger.error('Create baseline config error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: '该字段标识已存在' });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/hospital-baseline/configs/:id
 * 更新基线字段配置（仅管理员）
 */
router.put('/configs/:id', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const data = updateFieldConfigSchema.parse(req.body);
    const config = await hospitalBaselineService.updateFieldConfig(id, data);
    res.json({ data: config });
  } catch (error: any) {
    logger.error('Update baseline config error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/hospital-baseline/configs/:id
 * 删除基线字段配置（仅管理员）
 */
router.delete('/configs/:id', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    await hospitalBaselineService.deleteFieldConfig(id);
    res.status(204).send();
  } catch (error: any) {
    logger.error('Delete baseline config error:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/hospital-baseline/data/:hospitalId
 * 获取医院基线数据
 */
router.get('/data/:hospitalId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { hospitalId } = req.params;
    const data = await hospitalBaselineService.getHospitalBaseline(hospitalId);
    res.json({ data });
  } catch (error: any) {
    logger.error('Get hospital baseline data error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/hospital-baseline/data/:hospitalId
 * 保存医院基线数据
 */
router.post('/data/:hospitalId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { hospitalId } = req.params;
    const { data } = saveBaselineDataSchema.parse(req.body);
    const result = await hospitalBaselineService.saveHospitalBaseline(
      hospitalId,
      data,
      req.user?.id
    );
    res.json({ data: result });
  } catch (error: any) {
    logger.error('Save hospital baseline data error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/hospital-baseline/data/:hospitalId/values
 * 获取医院基线数据中的特定字段值
 * Query params: fields=field1,field2,field3
 */
router.get('/data/:hospitalId/values', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { hospitalId } = req.params;
    const { fields } = req.query;

    if (!fields || typeof fields !== 'string') {
      return res.status(400).json({ error: 'fields parameter is required' });
    }

    const fieldKeys = fields.split(',').map(f => f.trim());
    const values = await hospitalBaselineService.getBaselineValues(hospitalId, fieldKeys);
    res.json({ data: values });
  } catch (error: any) {
    logger.error('Get baseline values error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
