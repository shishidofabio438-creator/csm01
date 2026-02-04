// 医院控制器
import { Response } from 'express';
import { z } from 'zod';
import { BaseController } from './BaseController';
import { hospitalService } from '../services/hospitalService';
import { AuthenticatedRequest, Hospital } from '../types';
import { validatePaginationParams, validateSearchString } from '../utils/validation';

// 验证 schema
const createHospitalSchema = z.object({
  name: z.string().min(1),
  province: z.string().min(1),
  region: z.string().min(1),
  manager_id: z.string().uuid().optional(),
  health_level: z.enum(['green', 'yellow', 'red']).optional(),
});

const updateHospitalSchema = createHospitalSchema.partial();

export class HospitalController extends BaseController {
  /**
   * 获取医院列表
   */
  async getHospitals(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      if (!req.user) {
        return this.unauthorized(res, 'User not authenticated');
      }

      const { region, province, health_level, search, limit, offset } = req.query;

      // 根据用户角色过滤
      let filterRegion = region as string | undefined;
      if (req.user.roles?.some((r: any) => r.name === 'manager') && req.user.region) {
        filterRegion = req.user.region;
      }

      const { limit: validLimit, offset: validOffset } = validatePaginationParams(
        limit as string | number | undefined,
        offset as string | number | undefined
      );
      const validSearch = validateSearchString(search as string);

      const { hospitals, total } = await hospitalService.getHospitals({
        region: filterRegion,
        province: province as string,
        health_level: health_level as any,
        search: validSearch || undefined,
        limit: validLimit,
        offset: validOffset,
      });

      return this.paginated(res, hospitals, total, validLimit, validOffset);
    } catch (error: any) {
      return this.handleError(res, error, 'Get hospitals error');
    }
  }

  /**
   * 获取医院详情
   */
  async getHospitalById(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const hospital = await hospitalService.getHospitalById(req.params.id);

      if (!hospital) {
        return this.notFound(res, 'Hospital not found');
      }

      return this.success(res, hospital);
    } catch (error: any) {
      return this.handleError(res, error, 'Get hospital error');
    }
  }

  /**
   * 创建医院
   */
  async createHospital(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const data = createHospitalSchema.parse(req.body);
      const hospital = await hospitalService.createHospital(
        data as Omit<Hospital, 'id' | 'created_at' | 'updated_at'>
      );
      return this.created(res, hospital);
    } catch (error: any) {
      return this.handleError(res, error, 'Create hospital error');
    }
  }

  /**
   * 更新医院
   */
  async updateHospital(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const data = updateHospitalSchema.parse(req.body);
      const hospital = await hospitalService.updateHospital(
        req.params.id,
        data as Partial<Hospital>
      );
      return this.success(res, hospital);
    } catch (error: any) {
      return this.handleError(res, error, 'Update hospital error');
    }
  }

  /**
   * 删除医院
   */
  async deleteHospital(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      await hospitalService.deleteHospital(req.params.id);
      return this.noContent(res);
    } catch (error: any) {
      return this.handleError(res, error, 'Delete hospital error');
    }
  }

  /**
   * 获取医院统计
   */
  async getHospitalStats(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const stats = await hospitalService.getHospitalStats();
      return this.success(res, stats);
    } catch (error: any) {
      return this.handleError(res, error, 'Get hospital stats error');
    }
  }
}

export const hospitalController = new HospitalController();
