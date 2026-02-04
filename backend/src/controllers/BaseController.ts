// 基础控制器
// 提供通用的响应处理方法

import { Response } from 'express';
import { ZodError } from 'zod';
import { logger } from '../app';

export class BaseController {
  /**
   * 成功响应
   */
  protected success<T>(res: Response, data: T, statusCode = 200): Response {
    return res.status(statusCode).json({ data });
  }

  /**
   * 分页响应
   */
  protected paginated<T>(
    res: Response,
    data: T[],
    total: number,
    limit: number,
    offset: number
  ): Response {
    return res.json({ data, total, limit, offset });
  }

  /**
   * 创建成功响应
   */
  protected created<T>(res: Response, data: T): Response {
    return this.success(res, data, 201);
  }

  /**
   * 无内容响应
   */
  protected noContent(res: Response): Response {
    return res.status(204).send();
  }

  /**
   * 错误响应
   */
  protected error(res: Response, message: string, statusCode = 400): Response {
    return res.status(statusCode).json({ error: message });
  }

  /**
   * 未找到响应
   */
  protected notFound(res: Response, message = 'Resource not found'): Response {
    return this.error(res, message, 404);
  }

  /**
   * 未授权响应
   */
  protected unauthorized(res: Response, message = 'Unauthorized'): Response {
    return this.error(res, message, 401);
  }

  /**
   * 禁止访问响应
   */
  protected forbidden(res: Response, message = 'Forbidden'): Response {
    return this.error(res, message, 403);
  }

  /**
   * 服务器错误响应
   */
  protected serverError(res: Response, error: any, context: string): Response {
    logger.error(`${context}:`, error);
    return this.error(res, 'Internal server error', 500);
  }

  /**
   * 处理验证错误
   */
  protected handleValidationError(res: Response, error: ZodError): Response {
    return res.status(400).json({
      error: 'Validation failed',
      details: error.errors,
    });
  }

  /**
   * 统一错误处理
   */
  protected handleError(res: Response, error: any, context: string): Response {
    if (error instanceof ZodError) {
      return this.handleValidationError(res, error);
    }

    if (error.message) {
      // 业务逻辑错误
      if (
        error.message.includes('not found') ||
        error.message.includes('不存在')
      ) {
        return this.notFound(res, error.message);
      }
      if (
        error.message.includes('already exists') ||
        error.message.includes('已存在')
      ) {
        return this.error(res, error.message, 409);
      }
      if (
        error.message.includes('Cannot delete') ||
        error.message.includes('无法删除')
      ) {
        return this.error(res, error.message, 400);
      }
      return this.error(res, error.message);
    }

    return this.serverError(res, error, context);
  }
}
