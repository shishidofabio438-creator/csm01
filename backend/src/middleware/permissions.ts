import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types';
import db from '../database/connection';
import { logger } from '../app';

/**
 * 检查用户是否有权访问特定医院的数据
 */
export const checkHospitalAccess = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
  hospitalId: string
) => {
  if (!req.user) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  // 管理员可以访问所有医院
  if (req.user.roles?.some((r: any) => r.name === 'admin')) {
    return next();
  }

  try {
    const hospital = await db('hospitals').where('id', hospitalId).first();

    if (!hospital) {
      return res.status(404).json({ error: 'Hospital not found' });
    }

    // 区域负责人可以访问所属区域的医院
    if (req.user.roles?.some((r: any) => r.name === 'manager') && req.user.region === hospital.region) {
      return next();
    }

    // CSM只能访问自己负责的医院
    if (req.user.roles?.some((r: any) => r.name === 'csm') && hospital.manager_id === req.user.id) {
      return next();
    }

    logger.warn(`Access denied: ${req.user.id} tried to access hospital ${hospitalId}`);
    return res.status(403).json({ error: 'Access denied to this hospital' });
  } catch (error) {
    logger.error('Error checking hospital access:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * 获取用户可以访问的医院列表过滤条件
 */
export const getHospitalAccessFilter = (userId: string, userRole: string, userRegion?: string) => {
  if (userRole === 'admin') {
    return {}; // 管理员可以看到所有医院
  }

  if (userRole === 'manager' && userRegion) {
    return { region: userRegion }; // 区域负责人只能看到所属区域
  }

  if (userRole === 'csm') {
    return { manager_id: userId }; // CSM只能看到自己负责的医院
  }

  return null; // 其他角色无权访问
};

/**
 * 中间件：检查医院访问权限
 */
export const hospitalAccessMiddleware = (hospitalIdParam: string = 'hospitalId') => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const hospitalId = req.params[hospitalIdParam];
    if (!hospitalId) {
      return res.status(400).json({ error: 'Hospital ID is required' });
    }

    await checkHospitalAccess(req, res, next, hospitalId);
  };
};
