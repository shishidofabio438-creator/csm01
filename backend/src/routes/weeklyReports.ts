import { Router, Request, Response } from 'express';
import { weeklyReportService } from '../services/weeklyReportService';
import { authenticateToken } from '../middleware/auth';

const router = Router();

/**
 * 获取医院的周报列表
 * GET /api/v1/weekly-reports/hospital/:hospitalId
 */
router.get('/hospital/:hospitalId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { hospitalId } = req.params;
    const { year, status, limit, offset } = req.query;

    const result = await weeklyReportService.getWeeklyReports(hospitalId, {
      year: year ? Number(year) : undefined,
      status: status as string,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });

    res.json({
      data: result.reports,
      total: result.total,
    });
  } catch (error: any) {
    console.error('Failed to get weekly reports:', error);
    res.status(500).json({ error: error.message || 'Failed to get weekly reports' });
  }
});

/**
 * 获取单个周报
 * GET /api/v1/weekly-reports/:id
 */
router.get('/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const report = await weeklyReportService.getWeeklyReportById(id);

    if (!report) {
      return res.status(404).json({ error: 'Weekly report not found' });
    }

    res.json({ data: report });
  } catch (error: any) {
    console.error('Failed to get weekly report:', error);
    res.status(500).json({ error: error.message || 'Failed to get weekly report' });
  }
});

/**
 * 创建周报
 * POST /api/v1/weekly-reports/hospital/:hospitalId
 */
router.post('/hospital/:hospitalId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { hospitalId } = req.params;
    const { year, week_number, content, status } = req.body;
    const userId = (req as any).user?.id;

    if (!year || !week_number || !content) {
      return res.status(400).json({ error: '请填写完整的周报信息' });
    }

    // 检查是否已存在该周的周报
    const exists = await weeklyReportService.checkWeeklyReportExists(hospitalId, year, week_number);
    if (exists) {
      return res.status(400).json({ error: '该周已有周报，请编辑现有周报' });
    }

    const report = await weeklyReportService.createWeeklyReport({
      hospital_id: hospitalId,
      author_id: userId,
      year,
      week_number,
      content,
      status: status || 'submitted',
    });

    res.status(201).json({ data: report });
  } catch (error: any) {
    console.error('Failed to create weekly report:', error);
    res.status(500).json({ error: error.message || 'Failed to create weekly report' });
  }
});

/**
 * 更新周报
 * PUT /api/v1/weekly-reports/:id
 */
router.put('/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { content, status } = req.body;

    const report = await weeklyReportService.updateWeeklyReport(id, {
      content,
      status,
    });

    res.json({ data: report });
  } catch (error: any) {
    console.error('Failed to update weekly report:', error);
    if (error.message === 'Weekly report not found') {
      return res.status(404).json({ error: 'Weekly report not found' });
    }
    res.status(500).json({ error: error.message || 'Failed to update weekly report' });
  }
});

/**
 * 审核周报
 * PUT /api/v1/weekly-reports/:id/review
 */
router.put('/:id/review', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, review_comment } = req.body;
    const reviewerId = (req as any).user?.id;

    if (!status || !['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: '请选择审核结果（approved 或 rejected）' });
    }

    const report = await weeklyReportService.reviewWeeklyReport(id, {
      reviewer_id: reviewerId,
      status,
      review_comment,
    });

    res.json({ data: report });
  } catch (error: any) {
    console.error('Failed to review weekly report:', error);
    if (error.message === 'Weekly report not found') {
      return res.status(404).json({ error: 'Weekly report not found' });
    }
    res.status(500).json({ error: error.message || 'Failed to review weekly report' });
  }
});

/**
 * 删除周报
 * DELETE /api/v1/weekly-reports/:id
 */
router.delete('/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await weeklyReportService.deleteWeeklyReport(id);
    res.json({ message: 'Weekly report deleted successfully' });
  } catch (error: any) {
    console.error('Failed to delete weekly report:', error);
    if (error.message === 'Weekly report not found') {
      return res.status(404).json({ error: 'Weekly report not found' });
    }
    res.status(500).json({ error: error.message || 'Failed to delete weekly report' });
  }
});

export default router;
