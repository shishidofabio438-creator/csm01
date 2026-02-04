import { Router, Request, Response } from 'express';
import multer from 'multer';
import { authenticateToken, authorize } from '../middleware/auth';
import { hospitalAccessMiddleware } from '../middleware/permissions';
import { excelImportService } from '../services/excelImportService';
import { AuthenticatedRequest } from '../types';
import { logger } from '../app';

const router = Router();

// 配置 multer 用于文件上传
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    // 只允许 Excel 文件
    if (
      file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      file.mimetype === 'application/vnd.ms-excel' ||
      file.originalname.endsWith('.xlsx') ||
      file.originalname.endsWith('.xls')
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files are allowed'));
    }
  },
});

/**
 * GET /api/excel-import
 * 获取导入记录
 */
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { hospital_id, status, limit, offset } = req.query;

    const { records, total } = await excelImportService.getImportRecords({
      hospital_id: hospital_id as string,
      status: status as any,
      limit: limit ? parseInt(limit as string) : 50,
      offset: offset ? parseInt(offset as string) : 0,
    });

    res.json({
      data: records,
      total,
      limit: limit ? parseInt(limit as string) : 50,
      offset: offset ? parseInt(offset as string) : 0,
    });
  } catch (error: any) {
    logger.error('Get import records error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/excel-import/:id
 * 获取导入记录详情
 */
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const record = await excelImportService.getImportRecordById(req.params.id);

    if (!record) {
      return res.status(404).json({ error: 'Import record not found' });
    }

    res.json({ data: record });
  } catch (error: any) {
    logger.error('Get import record error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/excel-import/hospitals/:hospitalId/operational-data
 * 导入运营数据
 */
router.post(
  '/hospitals/:hospitalId/operational-data',
  authenticateToken,
  authorize(['admin', 'manager', 'csm']),
  hospitalAccessMiddleware('hospitalId'),
  upload.single('file'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const result = await excelImportService.importOperationalData(
        req.params.hospitalId,
        req.file.buffer,
        req.user?.id
      );

      res.status(201).json(result);
    } catch (error: any) {
      logger.error('Import operational data error:', error);
      res.status(400).json({ error: error.message });
    }
  }
);

/**
 * POST /api/excel-import/hospitals/:hospitalId/time-statistics
 * 导入时间统计
 */
router.post(
  '/hospitals/:hospitalId/time-statistics',
  authenticateToken,
  authorize(['admin', 'manager', 'csm']),
  hospitalAccessMiddleware('hospitalId'),
  upload.single('file'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const result = await excelImportService.importTimeStatistics(
        req.params.hospitalId,
        req.file.buffer,
        req.user?.id
      );

      res.status(201).json(result);
    } catch (error: any) {
      logger.error('Import time statistics error:', error);
      res.status(400).json({ error: error.message });
    }
  }
);

/**
 * GET /api/excel-import/hospitals/:hospitalId/history
 * 获取导入历史
 */
router.get(
  '/hospitals/:hospitalId/history',
  authenticateToken,
  hospitalAccessMiddleware('hospitalId'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { limit } = req.query;

      const history = await excelImportService.getImportHistory(
        req.params.hospitalId,
        limit ? parseInt(limit as string) : 20
      );

      res.json({ data: history });
    } catch (error: any) {
      logger.error('Get import history error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;
