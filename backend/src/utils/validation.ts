/**
 * 验证工具函数
 * 用于验证和清理用户输入
 */

/**
 * 验证和清理分页参数
 * @param limit 每页数量
 * @param offset 偏移量
 * @returns 清理后的分页参数
 */
export function validatePaginationParams(
  limit?: string | number,
  offset?: string | number
): { limit: number; offset: number } {
  // 验证 limit
  let parsedLimit = 50;
  if (limit) {
    const num = typeof limit === 'string' ? parseInt(limit, 10) : limit;
    if (!isNaN(num) && num > 0) {
      parsedLimit = Math.min(num, 1000); // 最多 1000
    }
  }

  // 验证 offset
  let parsedOffset = 0;
  if (offset) {
    const num = typeof offset === 'string' ? parseInt(offset, 10) : offset;
    if (!isNaN(num) && num >= 0) {
      parsedOffset = num;
    }
  }

  return { limit: parsedLimit, offset: parsedOffset };
}

/**
 * 验证搜索字符串
 * @param search 搜索字符串
 * @param maxLength 最大长度
 * @returns 清理后的搜索字符串，如果无效则返回 null
 */
export function validateSearchString(
  search?: string,
  maxLength: number = 100
): string | null {
  if (!search || typeof search !== 'string') {
    return null;
  }

  const trimmed = search.trim();
  if (trimmed.length === 0 || trimmed.length > maxLength) {
    return null;
  }

  return trimmed;
}

/**
 * 验证 UUID
 * @param uuid UUID 字符串
 * @returns 是否有效
 */
export function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

/**
 * 验证年份
 * @param year 年份
 * @returns 是否有效
 */
export function isValidYear(year: any): boolean {
  const num = typeof year === 'string' ? parseInt(year, 10) : year;
  return !isNaN(num) && num >= 1900 && num <= 2100;
}

/**
 * 验证月份
 * @param month 月份
 * @returns 是否有效
 */
export function isValidMonth(month: any): boolean {
  const num = typeof month === 'string' ? parseInt(month, 10) : month;
  return !isNaN(num) && num >= 1 && num <= 12;
}

/**
 * 验证日期范围
 * @param startDate 开始日期
 * @param endDate 结束日期
 * @returns 是否有效
 */
export function isValidDateRange(startDate: string, endDate: string): boolean {
  try {
    const start = new Date(startDate);
    const end = new Date(endDate);
    return start < end && !isNaN(start.getTime()) && !isNaN(end.getTime());
  } catch {
    return false;
  }
}

/**
 * 验证文件大小
 * @param size 文件大小（字节）
 * @param maxSize 最大大小（字节）
 * @returns 是否有效
 */
export function isValidFileSize(size: number, maxSize: number = 10 * 1024 * 1024): boolean {
  return size > 0 && size <= maxSize;
}

/**
 * 验证电子邮件
 * @param email 电子邮件地址
 * @returns 是否有效
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * 验证电话号码
 * @param phone 电话号码
 * @returns 是否有效
 */
export function isValidPhone(phone: string): boolean {
  const phoneRegex = /^1[3-9]\d{9}$/; // 中国手机号
  return phoneRegex.test(phone);
}

/**
 * 清理 HTML 标签
 * @param input 输入字符串
 * @returns 清理后的字符串
 */
export function sanitizeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

/**
 * 错误响应类型定义
 */
export interface ErrorResponse {
  error: string;
  details?: any;
  code?: string;
}

/**
 * 应用错误类
 */
export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code?: string,
    public details?: any
  ) {
    super(message);
    this.name = 'AppError';
  }
}

/**
 * 验证错误 (400)
 */
export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(400, message, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
  }
}

/**
 * 未认证错误 (401)
 */
export class AuthenticationError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super(401, message, 'AUTHENTICATION_ERROR');
    this.name = 'AuthenticationError';
  }
}

/**
 * 权限错误 (403)
 */
export class AuthorizationError extends AppError {
  constructor(message: string = 'Forbidden') {
    super(403, message, 'AUTHORIZATION_ERROR');
    this.name = 'AuthorizationError';
  }
}

/**
 * 资源不存在错误 (404)
 */
export class NotFoundError extends AppError {
  constructor(message: string = 'Not found') {
    super(404, message, 'NOT_FOUND_ERROR');
    this.name = 'NotFoundError';
  }
}

/**
 * 冲突错误 (409)
 */
export class ConflictError extends AppError {
  constructor(message: string = 'Conflict') {
    super(409, message, 'CONFLICT_ERROR');
    this.name = 'ConflictError';
  }
}

/**
 * 服务器错误 (500)
 */
export class ServerError extends AppError {
  constructor(message: string = 'Internal server error') {
    super(500, message, 'SERVER_ERROR');
    this.name = 'ServerError';
  }
}

/**
 * 格式化错误响应
 * @param error 错误对象
 * @returns 格式化的错误响应
 */
export function formatErrorResponse(error: any): { statusCode: number; response: ErrorResponse } {
  if (error instanceof AppError) {
    return {
      statusCode: error.statusCode,
      response: {
        error: error.message,
        code: error.code,
        ...(error.details && { details: error.details }),
      },
    };
  }

  // 默认返回 500 错误
  return {
    statusCode: 500,
    response: {
      error: 'Internal server error',
      code: 'SERVER_ERROR',
    },
  };
}
