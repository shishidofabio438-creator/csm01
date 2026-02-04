import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { dashboardService } from '../services/dashboardService';
import { AuthenticatedRequest } from '../types';
import { logger } from '../app';

const router = Router();

/**
 * GET /api/dashboard/stats
 * 获取仪表板统计数据
 */
router.get('/stats', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const stats = await dashboardService.getDashboardStats();
    res.json({ data: stats });
  } catch (error: any) {
    logger.error('Get dashboard stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/dashboard/hospitals
 * 获取医院统计
 */
router.get('/hospitals', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const stats = await dashboardService.getHospitalStats();
    res.json({ data: stats });
  } catch (error: any) {
    logger.error('Get hospital stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/dashboard/module-status
 * 获取模块状态分布
 */
router.get('/module-status', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const distribution = await dashboardService.getModuleStatusDistribution();
    res.json({ data: distribution });
  } catch (error: any) {
    logger.error('Get module status distribution error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/dashboard/health-level
 * 获取健康度分布
 */
router.get('/health-level', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const distribution = await dashboardService.getHealthLevelDistribution();
    res.json({ data: distribution });
  } catch (error: any) {
    logger.error('Get health level distribution error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/dashboard/trends/operational-data
 * 获取运营数据趋势
 */
router.get('/trends/operational-data', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { days } = req.query;
    const daysNum = days ? parseInt(days as string) : 30;

    const trends = await dashboardService.getOperationalDataTrends(daysNum);
    res.json({ data: trends });
  } catch (error: any) {
    logger.error('Get operational data trends error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/dashboard/trends/module/:moduleName
 * 获取模块趋势
 */
router.get('/trends/module/:moduleName', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { days } = req.query;
    const daysNum = days ? parseInt(days as string) : 30;

    const trends = await dashboardService.getModuleTrends(req.params.moduleName, daysNum);
    res.json({ data: trends });
  } catch (error: any) {
    logger.error('Get module trends error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/dashboard/bugs
 * 获取缺陷统计
 */
router.get('/bugs', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const stats = await dashboardService.getBugStats();
    res.json({ data: stats });
  } catch (error: any) {
    logger.error('Get bug stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/dashboard/time-statistics
 * 获取时间统计汇总
 */
router.get('/time-statistics', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { year } = req.query;

    if (!year) {
      return res.status(400).json({ error: 'year is required' });
    }

    const summary = await dashboardService.getTimeStatisticsSummary(parseInt(year as string));
    res.json({ data: summary });
  } catch (error: any) {
    logger.error('Get time statistics summary error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/dashboard/activity
 * 获取最近的活动
 */
router.get('/activity', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { limit } = req.query;
    const limitNum = limit ? parseInt(limit as string) : 20;

    const activity = await dashboardService.getRecentActivity(limitNum);
    res.json({ data: activity });
  } catch (error: any) {
    logger.error('Get recent activity error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
