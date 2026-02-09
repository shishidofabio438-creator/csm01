import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, authorize } from '../middleware/auth';
import { hospitalAccessMiddleware } from '../middleware/permissions';
import { AuthenticatedRequest } from '../types';
import { logger } from '../app';
import { moduleFieldService } from '../services/moduleFieldService';

const router = Router();

// ==================== 字段配置 Schema ====================

const createFieldConfigSchema = z.object({
  moduleName: z.string().min(1),
  fieldType: z.enum(['baseline', 'weekly']),
  fieldKey: z.string().min(1).max(100),
  fieldLabel: z.string().min(1).max(100),
  dataType: z.enum(['number', 'text', 'percentage', 'date']).optional(),
  isRequired: z.boolean().optional(),
  isAutoCalculated: z.boolean().optional(),
  calculationFormula: z.string().max(500).optional(),
  dependsOn: z.string().max(500).optional(),
  sortOrder: z.number().int().optional(),
  defaultValue: z.string().max(255).optional(),
  placeholder: z.string().max(255).optional(),
  unit: z.string().max(50).optional(),
});

const updateFieldConfigSchema = z.object({
  fieldLabel: z.string().min(1).max(100).optional(),
  dataType: z.enum(['number', 'text', 'percentage', 'date']).optional(),
  isRequired: z.boolean().optional(),
  isAutoCalculated: z.boolean().optional(),
  calculationFormula: z.string().max(500).optional(),
  dependsOn: z.string().max(500).optional(),
  sortOrder: z.number().int().optional(),
  defaultValue: z.string().max(255).optional(),
  placeholder: z.string().max(255).optional(),
  unit: z.string().max(50).optional(),
});

// ==================== 字段配置路由 ====================

/**
 * GET /api/module-fields/modules
 * 获取所有模块名称列表
 */
router.get('/modules', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const modules = await moduleFieldService.getModuleNames();
    res.json({ data: modules });
  } catch (error: any) {
    logger.error('Get module names error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/module-fields/configs
 * 获取所有字段配置（按模块分组）
 */
router.get('/configs', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const configs = await moduleFieldService.getAllFieldConfigs();
    res.json({ data: configs });
  } catch (error: any) {
    logger.error('Get all field configs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/module-fields/configs/:moduleName
 * 获取指定模块的字段配置
 */
router.get('/configs/:moduleName', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { moduleName } = req.params;
    const { fieldType } = req.query;

    const configs = await moduleFieldService.getFieldConfigs(
      moduleName,
      fieldType as 'baseline' | 'weekly' | undefined
    );

    res.json({ data: configs });
  } catch (error: any) {
    logger.error('Get field configs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/module-fields/configs
 * 创建字段配置（仅管理员）
 */
router.post('/configs', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createFieldConfigSchema.parse(req.body);
    const config = await moduleFieldService.createFieldConfig(data);
    res.status(201).json({ data: config });
  } catch (error: any) {
    logger.error('Create field config error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/module-fields/configs/:id
 * 更新字段配置（仅管理员）
 */
router.put('/configs/:id', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const data = updateFieldConfigSchema.parse(req.body);
    const config = await moduleFieldService.updateFieldConfig(id, data);
    res.json({ data: config });
  } catch (error: any) {
    logger.error('Update field config error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/module-fields/configs/:id
 * 删除字段配置（仅管理员）
 */
router.delete('/configs/:id', authenticateToken, authorize(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    await moduleFieldService.deleteFieldConfig(id);
    res.status(204).send();
  } catch (error: any) {
    logger.error('Delete field config error:', error);
    res.status(400).json({ error: error.message });
  }
});

// ==================== 模块数据路由 ====================

/**
 * GET /api/module-fields/data/:hospitalId/:moduleName/baseline
 * 获取基线数据
 */
router.get(
  '/data/:hospitalId/:moduleName/baseline',
  authenticateToken,
  hospitalAccessMiddleware('hospitalId'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { hospitalId, moduleName } = req.params;
      const data = await moduleFieldService.getBaselineData(hospitalId, moduleName);
      res.json({ data });
    } catch (error: any) {
      logger.error('Get baseline data error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

/**
 * POST /api/module-fields/data/:hospitalId/:moduleName/baseline
 * 保存基线数据
 */
router.post(
  '/data/:hospitalId/:moduleName/baseline',
  authenticateToken,
  authorize(['admin', 'manager', 'csm']),
  hospitalAccessMiddleware('hospitalId'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { hospitalId, moduleName } = req.params;
      const data = await moduleFieldService.saveBaselineData(
        hospitalId,
        moduleName,
        req.body,
        req.user?.id
      );
      res.json({ data });
    } catch (error: any) {
      logger.error('Save baseline data error:', error);
      res.status(400).json({ error: error.message });
    }
  }
);

/**
 * GET /api/module-fields/data/:hospitalId/:moduleName/weekly
 * 获取周数据列表
 */
router.get(
  '/data/:hospitalId/:moduleName/weekly',
  authenticateToken,
  hospitalAccessMiddleware('hospitalId'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { hospitalId, moduleName } = req.params;
      const { year, weekNumber, limit, offset } = req.query;

      const result = await moduleFieldService.getWeeklyData(hospitalId, moduleName, {
        year: year ? Number(year) : undefined,
        weekNumber: weekNumber ? Number(weekNumber) : undefined,
        limit: limit ? Number(limit) : undefined,
        offset: offset ? Number(offset) : undefined,
      });

      res.json(result);
    } catch (error: any) {
      logger.error('Get weekly data error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

/**
 * POST /api/module-fields/data/:hospitalId/:moduleName/weekly
 * 保存周数据
 */
router.post(
  '/data/:hospitalId/:moduleName/weekly',
  authenticateToken,
  authorize(['admin', 'manager', 'csm']),
  hospitalAccessMiddleware('hospitalId'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { hospitalId, moduleName } = req.params;
      const { year, weekNumber, ...fieldData } = req.body;

      if (!year || !weekNumber) {
        return res.status(400).json({ error: '年份和周数是必填项' });
      }

      const data = await moduleFieldService.saveWeeklyData(
        hospitalId,
        moduleName,
        Number(year),
        Number(weekNumber),
        fieldData,
        req.user?.id
      );

      res.json({ data });
    } catch (error: any) {
      logger.error('Save weekly data error:', error);
      res.status(400).json({ error: error.message });
    }
  }
);

/**
 * DELETE /api/module-fields/data/:id
 * 删除周数据
 */
router.delete(
  '/data/:id',
  authenticateToken,
  authorize(['admin', 'manager', 'csm']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      await moduleFieldService.deleteWeeklyData(id);
      res.status(204).send();
    } catch (error: any) {
      logger.error('Delete weekly data error:', error);
      res.status(400).json({ error: error.message });
    }
  }
);

/**
 * GET /api/module-fields/data/:hospitalId/baselines
 * 获取医院所有模块的基线数据
 */
router.get(
  '/data/:hospitalId/baselines',
  authenticateToken,
  hospitalAccessMiddleware('hospitalId'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { hospitalId } = req.params;
      const data = await moduleFieldService.getAllBaselineData(hospitalId);
      res.json({ data });
    } catch (error: any) {
      logger.error('Get all baseline data error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;
