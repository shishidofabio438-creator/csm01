import { Request, Response, NextFunction } from 'express';

/**
 * 速率限制存储 - 简单的内存实现
 * 生产环境应使用 Redis
 */
class RateLimitStore {
  private store: Map<string, { count: number; resetTime: number }> = new Map();
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    // 每分钟清理过期的记录
    this.cleanupInterval = setInterval(() => {
      const now = Date.now();
      for (const [key, value] of this.store.entries()) {
        if (value.resetTime < now) {
          this.store.delete(key);
        }
      }
    }, 60000);
  }

  /**
   * 检查是否超过限制
   */
  isLimited(key: string, limit: number, windowMs: number): boolean {
    const now = Date.now();
    const record = this.store.get(key);

    if (!record || record.resetTime < now) {
      // 创建新记录
      this.store.set(key, { count: 1, resetTime: now + windowMs });
      return false;
    }

    record.count++;
    return record.count > limit;
  }

  /**
   * 获取当前计数
   */
  getCount(key: string): number {
    const record = this.store.get(key);
    if (!record || record.resetTime < Date.now()) {
      return 0;
    }
    return record.count;
  }

  /**
   * 清理资源
   */
  destroy(): void {
    clearInterval(this.cleanupInterval);
    this.store.clear();
  }
}

const store = new RateLimitStore();

/**
 * 创建速率限制中间件
 * @param options 配置选项
 */
export function createRateLimiter(options: {
  windowMs?: number; // 时间窗口（毫秒），默认 15 分钟
  max?: number; // 最大请求数，默认 100
  keyGenerator?: (req: Request) => string; // 生成限制键的函数
  message?: string; // 超限时的错误消息
  statusCode?: number; // 超限时的状态码
}) {
  const {
    windowMs = 15 * 60 * 1000, // 15 分钟
    max = 100,
    keyGenerator = (req: Request) => req.ip || 'unknown',
    message = 'Too many requests, please try again later.',
    statusCode = 429,
  } = options;

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = keyGenerator(req);

    if (store.isLimited(key, max, windowMs)) {
      const count = store.getCount(key);
      res.status(statusCode).json({
        error: message,
        retryAfter: Math.ceil(windowMs / 1000),
        currentCount: count,
      });
      return;
    }

    // 添加速率限制信息到响应头
    res.setHeader('X-RateLimit-Limit', max.toString());
    res.setHeader('X-RateLimit-Remaining', (max - store.getCount(key)).toString());
    res.setHeader('X-RateLimit-Reset', new Date(Date.now() + windowMs).toISOString());

    next();
  };
}

/**
 * 预定义的速率限制器
 */
export const rateLimiters = {
  // 登录端点：开发环境每 15 分钟最多 100 次，生产环境 5 次
  login: createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'production' ? 5 : 100,
    message: 'Too many login attempts, please try again later.',
  }),

  // 注册端点：每小时最多 3 次
  register: createRateLimiter({
    windowMs: 60 * 60 * 1000,
    max: 3,
    message: 'Too many registration attempts, please try again later.',
  }),

  // 密码重置：每小时最多 3 次
  passwordReset: createRateLimiter({
    windowMs: 60 * 60 * 1000,
    max: 3,
    message: 'Too many password reset attempts, please try again later.',
  }),

  // 通用 API：每分钟最多 60 次
  api: createRateLimiter({
    windowMs: 60 * 1000,
    max: 60,
    message: 'Too many requests, please try again later.',
  }),

  // 严格限制：每分钟最多 10 次
  strict: createRateLimiter({
    windowMs: 60 * 1000,
    max: 10,
    message: 'Too many requests, please try again later.',
  }),
};

/**
 * 清理资源
 */
export function cleanupRateLimiters(): void {
  store.destroy();
}
