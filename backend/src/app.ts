import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import winston from 'winston';
import { requestIdMiddleware } from './middleware/requestId';
import { rateLimiters } from './middleware/rateLimit';
import { swaggerDefinition, apiEndpoints } from './swagger';

dotenv.config();

// 导入路由
import authRouter from './routes/auth';
import hospitalsRouter from './routes/hospitals';
import modulesRouter from './routes/modules';
import operationalDataRouter from './routes/operationalData';
import operationLogsRouter from './routes/operationLogs';
import timeStatisticsRouter from './routes/timeStatistics';
import faqsRouter from './routes/faqs';
import bugsRouter from './routes/bugs';
import excelImportRouter from './routes/excelImport';
import dashboardRouter from './routes/dashboard';
import rolesRouter from './routes/roles';
import usersRouter from './routes/users';
import healthRouter from './routes/health';
import operationStatusesRouter from './routes/operationStatuses';
import moduleDefinitionsRouter from './routes/moduleDefinitions';
import regionsRouter from './routes/regions';
import provincesRouter from './routes/provinces';
import weeklyReportsRouter from './routes/weeklyReports';
import moduleOperationalRouter from './routes/moduleOperational';
import moduleStatusesRouter from './routes/moduleStatuses';
import moduleFieldsRouter from './routes/moduleFields';
import hospitalBaselineRouter from './routes/hospitalBaseline';

// 创建日志记录器
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'hospital-backend' },
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    ),
  }));
}

const app: Express = express();

// 中间件
const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
const corsOrigins = corsOrigin.split(',').map(origin => origin.trim());

app.use(cors({
  origin: corsOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 请求 ID 中间件 - 必须在其他中间件之前
app.use(requestIdMiddleware);

// 请求日志中间件
app.use((req: Request, res: Response, next: NextFunction) => {
  const requestId = (req as any).id;
  logger.info(`[${requestId}] ${req.method} ${req.path}`);
  next();
});

// 健康检查
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API 文档端点
app.get('/api/docs', (req: Request, res: Response) => {
  res.json(swaggerDefinition);
});

// API 端点列表
app.get('/api/endpoints', (req: Request, res: Response) => {
  res.json({
    version: 'v1',
    endpoints: apiEndpoints,
    total: apiEndpoints.length,
  });
});

// 健康检查路由
app.use('/api/v1/health', healthRouter);

// API 版本控制中间件
app.use((req: Request, res: Response, next: NextFunction) => {
  // 添加 API 版本信息到响应头
  res.setHeader('X-API-Version', 'v1');
  next();
});

// 应用速率限制到敏感端点
app.post('/api/v1/auth/login', rateLimiters.login);
app.post('/api/v1/auth/register', rateLimiters.register);
app.post('/api/v1/auth/password-reset', rateLimiters.passwordReset);

// API 路由 (v1)
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/roles', rolesRouter);
app.use('/api/v1/users', usersRouter);
app.use('/api/v1/hospitals', hospitalsRouter);
app.use('/api/v1/modules', modulesRouter);
app.use('/api/v1/operational-data', operationalDataRouter);
app.use('/api/v1/operation-logs', operationLogsRouter);
app.use('/api/v1/time-statistics', timeStatisticsRouter);
app.use('/api/v1/faqs', faqsRouter);
app.use('/api/v1/bugs', bugsRouter);
app.use('/api/v1/excel-import', excelImportRouter);
app.use('/api/v1/dashboard', dashboardRouter);
app.use('/api/v1/operation-statuses', operationStatusesRouter);
app.use('/api/v1/module-definitions', moduleDefinitionsRouter);
app.use('/api/v1/regions', regionsRouter);
app.use('/api/v1/provinces', provincesRouter);
app.use('/api/v1/weekly-reports', weeklyReportsRouter);
app.use('/api/v1/module-operational', moduleOperationalRouter);
app.use('/api/v1/module-statuses', moduleStatusesRouter);
app.use('/api/v1/module-fields', moduleFieldsRouter);
app.use('/api/v1/hospital-baseline', hospitalBaselineRouter);

// 向后兼容：不带版本前缀的路由重定向到 v1
app.use('/api/auth', (req: Request, res: Response) => {
  res.redirect(301, `/api/v1/auth${req.url}`);
});
app.use('/api/roles', (req: Request, res: Response) => {
  res.redirect(301, `/api/v1/roles${req.url}`);
});
app.use('/api/users', (req: Request, res: Response) => {
  res.redirect(301, `/api/v1/users${req.url}`);
});
app.use('/api/hospitals', (req: Request, res: Response) => {
  res.redirect(301, `/api/v1/hospitals${req.url}`);
});
app.use('/api/modules', (req: Request, res: Response) => {
  res.redirect(301, `/api/v1/modules${req.url}`);
});
app.use('/api/operational-data', (req: Request, res: Response) => {
  res.redirect(301, `/api/v1/operational-data${req.url}`);
});
app.use('/api/operation-logs', (req: Request, res: Response) => {
  res.redirect(301, `/api/v1/operation-logs${req.url}`);
});
app.use('/api/time-statistics', (req: Request, res: Response) => {
  res.redirect(301, `/api/v1/time-statistics${req.url}`);
});
app.use('/api/faqs', (req: Request, res: Response) => {
  res.redirect(301, `/api/v1/faqs${req.url}`);
});
app.use('/api/bugs', (req: Request, res: Response) => {
  res.redirect(301, `/api/v1/bugs${req.url}`);
});
app.use('/api/excel-import', (req: Request, res: Response) => {
  res.redirect(301, `/api/v1/excel-import${req.url}`);
});
app.use('/api/dashboard', (req: Request, res: Response) => {
  res.redirect(301, `/api/v1/dashboard${req.url}`);
});
app.use('/api/module-fields', (req: Request, res: Response) => {
  res.redirect(307, `/api/v1/module-fields${req.url}`);
});
app.use('/api/hospital-baseline', (req: Request, res: Response) => {
  res.redirect(307, `/api/v1/hospital-baseline${req.url}`);
});
app.use('/api/module-operational', (req: Request, res: Response) => {
  res.redirect(307, `/api/v1/module-operational${req.url}`);
});
app.use('/api/module-statuses', (req: Request, res: Response) => {
  res.redirect(307, `/api/v1/module-statuses${req.url}`);
});
app.use('/api/weekly-reports', (req: Request, res: Response) => {
  res.redirect(307, `/api/v1/weekly-reports${req.url}`);
});
app.use('/api/module-definitions', (req: Request, res: Response) => {
  res.redirect(307, `/api/v1/module-definitions${req.url}`);
});
app.use('/api/operation-statuses', (req: Request, res: Response) => {
  res.redirect(307, `/api/v1/operation-statuses${req.url}`);
});

// 404 处理
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found' });
});

// 错误处理中间件
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  logger.error('Unhandled error:', err);

  const status = err.status || 500;
  const message = err.message || 'Internal server error';

  res.status(status).json({
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

export { app, logger };
