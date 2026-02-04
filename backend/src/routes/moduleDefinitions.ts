import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticateToken } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';
import { logger } from '../app';
import { moduleDefinitionRepository } from '../repositories/ModuleDefinitionRepository';

const router = Router();

// 验证 schema
const createModuleSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
});

const updateModuleSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
});

/**
 * GET /api/module-definitions
 * 获取所有模块定义
 */
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const modules = await moduleDefinitionRepository.getAllModules();

    // 获取每个模块的关联项目数量
    const modulesWithCount = await Promise.all(
      modules.map(async (module) => {
        const linkedProjectCount = await moduleDefinitionRepository.getLinkedProjectCount(module.name);
        return {
          ...module,
          linkedProjectCount,
        };
      })
    );

    res.json({ modules: modulesWithCount });
  } catch (error: any) {
    logger.error('Get module definitions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/module-definitions/:id
 * 获取单个模块定义
 */
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const module = await moduleDefinitionRepository.findById(id);

    if (!module) {
      return res.status(404).json({ error: '模块不存在' });
    }

    const linkedProjectCount = await moduleDefinitionRepository.getLinkedProjectCount(module.name);
    res.json({ module: { ...module, linkedProjectCount } });
  } catch (error: any) {
    logger.error('Get module definition error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/module-definitions/:id/hospitals
 * 获取模块关联的医院列表
 */
router.get('/:id/hospitals', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const module = await moduleDefinitionRepository.findById(id);

    if (!module) {
      return res.status(404).json({ error: '模块不存在' });
    }

    const hospitals = await moduleDefinitionRepository.getLinkedHospitals(module.name);
    res.json({ hospitals });
  } catch (error: any) {
    logger.error('Get module hospitals error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/module-definitions
 * 创建模块定义
 */
router.post('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const validation = createModuleSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ error: validation.error.errors[0].message });
    }

    const { name, description } = validation.data;

    // 检查名称是否重复
    const existing = await moduleDefinitionRepository.findByName(name);
    if (existing) {
      return res.status(400).json({ error: '该模块名称已存在' });
    }

    const module = await moduleDefinitionRepository.createModule({
      name,
      description,
    });

    logger.info(`Module definition created: ${name}`);
    res.status(201).json({ module: { ...module, linkedProjectCount: 0 } });
  } catch (error: any) {
    logger.error('Create module definition error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/module-definitions/:id
 * 更新模块定义
 */
router.put('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const validation = updateModuleSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ error: validation.error.errors[0].message });
    }

    const existingModule = await moduleDefinitionRepository.findById(id);
    if (!existingModule) {
      return res.status(404).json({ error: '模块不存在' });
    }

    const { name, description } = validation.data;

    // 如果修改名称，检查是否重复
    if (name && name !== existingModule.name) {
      const duplicate = await moduleDefinitionRepository.findByName(name);
      if (duplicate) {
        return res.status(400).json({ error: '该模块名称已存在' });
      }
    }

    const module = await moduleDefinitionRepository.updateModule(id, {
      name,
      description,
    });

    const linkedProjectCount = await moduleDefinitionRepository.getLinkedProjectCount(module.name);
    logger.info(`Module definition updated: ${module.name}`);
    res.json({ module: { ...module, linkedProjectCount } });
  } catch (error: any) {
    logger.error('Update module definition error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/module-definitions/:id
 * 删除模块定义
 */
router.delete('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;

    const result = await moduleDefinitionRepository.deleteModule(id);

    if (!result.success) {
      return res.status(400).json({ error: result.message });
    }

    logger.info(`Module definition deleted: ${id}`);
    res.json({ message: '删除成功' });
  } catch (error: any) {
    logger.error('Delete module definition error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
