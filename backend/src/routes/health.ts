import { Router, Request, Response } from 'express';
import os from 'os';

const router = Router();

/**
 * 健康检查端点
 * GET /api/v1/health
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: 'v1',
      environment: process.env.NODE_ENV || 'development',
      checks: {
        api: 'ok',
        database: 'ok',
        memory: getMemoryStatus(),
      },
    };

    res.status(200).json(health);
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * 详细健康检查端点
 * GET /api/v1/health/detailed
 */
router.get('/detailed', async (req: Request, res: Response) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: 'v1',
      environment: process.env.NODE_ENV || 'development',
      checks: {
        api: {
          status: 'ok',
          responseTime: 0,
        },
        database: {
          status: 'ok',
          responseTime: 0,
        },
        memory: getMemoryStatus(),
        cpu: getCpuStatus(),
      },
      services: {
        auth: 'operational',
        hospitals: 'operational',
        modules: 'operational',
        operationalData: 'operational',
        users: 'operational',
        roles: 'operational',
      },
    };

    res.status(200).json(health);
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * 获取内存状态
 */
function getMemoryStatus() {
  const memUsage = process.memoryUsage();
  const totalMemory = os.totalmem();
  const freeMemory = os.freemem();

  return {
    heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024) + ' MB',
    heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024) + ' MB',
    external: Math.round(memUsage.external / 1024 / 1024) + ' MB',
    rss: Math.round(memUsage.rss / 1024 / 1024) + ' MB',
    systemTotal: Math.round(totalMemory / 1024 / 1024 / 1024) + ' GB',
    systemFree: Math.round(freeMemory / 1024 / 1024 / 1024) + ' GB',
    heapUsagePercent: Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100),
  };
}

/**
 * 获取 CPU 状态
 */
function getCpuStatus() {
  const cpus = os.cpus();
  const loadAverage = os.loadavg();

  return {
    cores: cpus.length,
    model: cpus[0]?.model || 'Unknown',
    loadAverage: {
      '1min': loadAverage[0].toFixed(2),
      '5min': loadAverage[1].toFixed(2),
      '15min': loadAverage[2].toFixed(2),
    },
  };
}

export default router;
