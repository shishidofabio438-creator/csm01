import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authService } from '../services/authService';
import { authenticateToken, verifyRefreshToken, generateAccessToken } from '../middleware/auth';
import { AuthenticatedRequest, LoginRequest, RegisterRequest } from '../types';
import { logger } from '../app';

const router = Router();

// 验证 schema
const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(6),
});

const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['admin', 'manager', 'csm', 'faq_reviewer']).optional(),
  region: z.string().optional(),
});

/**
 * POST /api/auth/register
 * 用户注册 - 已禁用
 */
router.post('/register', async (req: Request, res: Response) => {
  try {
    res.status(403).json({ error: 'User registration is disabled. Please contact administrator.' });
  } catch (error: any) {
    logger.error('Registration error:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/auth/login
 * 用户登录
 */
router.post('/login', async (req: Request, res: Response) => {
  try {
    const data = loginSchema.parse(req.body);
    const result = await authService.login(data as LoginRequest);
    res.json(result);
  } catch (error: any) {
    logger.error('Login error:', error);
    if (error instanceof z.ZodError) {
      // 返回更友好的验证错误信息
      const firstError = error.errors[0];
      if (firstError?.path?.includes('password')) {
        return res.status(400).json({ error: '密码格式不正确，请输入至少6位密码' });
      }
      if (firstError?.path?.includes('username')) {
        return res.status(400).json({ error: '请输入用户名' });
      }
      return res.status(400).json({ error: '输入格式不正确，请检查' });
    }
    return res.status(401).json({ error: error.message });
  }
});

/**
 * POST /api/auth/refresh
 * 刷新 token
 */
router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    const payload = verifyRefreshToken(refreshToken);
    if (!payload) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    const accessToken = generateAccessToken(payload);
    res.json({ accessToken });
  } catch (error: any) {
    logger.error('Token refresh error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

const changePasswordSchema = z.object({
  oldPassword: z.string().min(6),
  newPassword: z.string().min(6),
});

/**
 * POST /api/auth/change-password
 * 修改密码
 */
router.post('/change-password', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const data = changePasswordSchema.parse(req.body);
    await authService.changePassword(req.user.id, data.oldPassword, data.newPassword);
    res.json({ message: 'Password changed successfully' });
  } catch (error: any) {
    logger.error('Change password error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    return res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/auth/me
 * 获取当前用户信息
 */
router.get('/me', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    // 检查是否是 mock 用户（ID 以 mock- 开头）
    if (req.user.id.startsWith('mock-')) {
      // 对于 mock 用户，从 token payload 构造用户对象
      const mockUser = {
        id: req.user.id,
        username: req.user.username,
        name: req.user.name,
        email: `${req.user.username}@example.com`,
        region: req.user.region,
        roles: req.user.roles.map(roleName => ({
          id: `mock-role-${roleName}`,
          name: roleName,
          description: `Mock ${roleName} role`,
          created_at: new Date(),
          updated_at: new Date(),
        })),
        created_at: new Date(),
        updated_at: new Date(),
      };
      return res.json({ user: mockUser });
    }

    // 对于真实用户，从数据库查询
    const user = await authService.getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (error: any) {
    logger.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
