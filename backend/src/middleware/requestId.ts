import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

/**
 * 请求 ID 中间件
 * 为每个请求生成唯一的 ID，用于日志追踪和调试
 */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  // 检查是否已有请求 ID（来自客户端或上游代理）
  const requestId = req.headers['x-request-id'] as string || uuidv4();

  // 将请求 ID 添加到请求对象
  (req as any).id = requestId;

  // 将请求 ID 添加到响应头
  res.setHeader('X-Request-ID', requestId);

  // 添加到日志上下文
  const originalLog = console.log;
  const originalError = console.error;
  const originalWarn = console.warn;

  // 为日志添加请求 ID 前缀
  (console as any).log = (...args: any[]) => {
    originalLog(`[${requestId}]`, ...args);
  };

  (console as any).error = (...args: any[]) => {
    originalError(`[${requestId}]`, ...args);
  };

  (console as any).warn = (...args: any[]) => {
    originalWarn(`[${requestId}]`, ...args);
  };

  // 在响应完成时恢复原始日志函数
  res.on('finish', () => {
    console.log = originalLog;
    console.error = originalError;
    console.warn = originalWarn;
  });

  next();
}

/**
 * 获取当前请求的 ID
 */
export function getRequestId(req: Request): string {
  return (req as any).id || 'unknown';
}
