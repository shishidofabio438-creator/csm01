import { Request, Response, NextFunction } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { AuthPayload, AuthenticatedRequest } from '../types';
import { logger } from '../app';

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is not set. Please configure it in your .env file.');
}

// 获取客户端 IP 地址
const getClientIp = (req: Request): string => {
  const xForwardedFor = req.headers['x-forwarded-for'];
  const forwardedIp = typeof xForwardedFor === 'string' ? xForwardedFor.split(',')[0] : undefined;
  return forwardedIp || req.socket.remoteAddress || 'unknown';
};

export const authenticateToken = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  const clientIp = getClientIp(req);

  if (!token) {
    logger.warn(`[SECURITY] Unauthorized access attempt to ${req.path} from ${clientIp} at ${new Date().toISOString()}`);
    res.status(401).json({ error: 'Access token required' });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthPayload;
    req.user = decoded;
    next();
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.warn(`[SECURITY] Invalid token attempt: ${errorMessage} from ${clientIp} at ${new Date().toISOString()}`);
    res.status(403).json({ error: 'Invalid or expired token' });
  }
};

export const authorize = (allowedRoles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      const clientIp = getClientIp(req);
      logger.warn(`[SECURITY] Unauthenticated access attempt to ${req.path} from ${clientIp} at ${new Date().toISOString()}`);
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    // 检查用户是否拥有任何允许的角色
    const hasRole = req.user.roles.some(role => allowedRoles.includes(role));
    if (!hasRole) {
      const clientIp = getClientIp(req);
      logger.warn(`[SECURITY] Unauthorized role access: user ${req.user.id} with roles ${req.user.roles.join(',')} tried to access ${req.path} from ${clientIp} at ${new Date().toISOString()}`);
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    // 记录敏感操作
    if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
      const clientIp = getClientIp(req);
      logger.info(`[AUDIT] Sensitive operation: user ${req.user.id} performed ${req.method} on ${req.path} from ${clientIp} at ${new Date().toISOString()}`);
    }

    next();
  };
};

/**
 * 生成访问令牌
 * @param payload 认证负载
 * @returns JWT 令牌
 */
export const generateAccessToken = (payload: AuthPayload): string => {
  const expiresIn = process.env.JWT_EXPIRES_IN || '24h';
  return jwt.sign(payload as object, JWT_SECRET, { expiresIn } as jwt.SignOptions);
};

/**
 * 生成刷新令牌
 * @param payload 认证负载
 * @returns JWT 刷新令牌
 */
export const generateRefreshToken = (payload: AuthPayload): string => {
  const refreshSecret = process.env.JWT_REFRESH_SECRET;
  if (!refreshSecret) {
    throw new Error('JWT_REFRESH_SECRET environment variable is not set. Please configure it in your .env file.');
  }
  const expiresIn = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
  return jwt.sign(payload as object, refreshSecret, { expiresIn } as jwt.SignOptions);
};

/**
 * 验证刷新令牌
 * @param token 刷新令牌
 * @returns 认证负载或 null
 */
export const verifyRefreshToken = (token: string): AuthPayload | null => {
  try {
    const refreshSecret = process.env.JWT_REFRESH_SECRET;
    if (!refreshSecret) {
      logger.error('JWT_REFRESH_SECRET environment variable is not set');
      return null;
    }
    const decoded = jwt.verify(token, refreshSecret) as AuthPayload;
    return decoded;
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.warn(`Invalid refresh token: ${errorMessage}`);
    return null;
  }
};
