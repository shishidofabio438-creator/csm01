import db from '../database/connection';
import { ExcelImport } from '../types';
import { logger } from '../app';
import * as XLSX from 'xlsx';
import { isValidFileSize } from '../utils/validation';

// 常量定义
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_ROWS = 10000; // 最大行数

export class ExcelImportService {
  /**
   * 获取导入记录
   */
  async getImportRecords(filters?: {
    hospital_id?: string;
    status?: 'pending' | 'processing' | 'completed' | 'failed';
    limit?: number;
    offset?: number;
  }): Promise<{ records: ExcelImport[]; total: number }> {
    let query = db('excel_imports');

    if (filters?.hospital_id) {
      query = query.where('hospital_id', filters.hospital_id);
    }
    if (filters?.status) {
      query = query.where('status', filters.status);
    }

    const total = await query.clone().count('* as count').first();
    const records = await query
      .orderBy('created_at', 'desc')
      .limit(filters?.limit || 50)
      .offset(filters?.offset || 0);

    return {
      records,
      total: Number(total?.count) || 0,
    };
  }

  /**
   * 获取导入记录详情
   */
  async getImportRecordById(id: string): Promise<ExcelImport | null> {
    const record = await db('excel_imports').where('id', id).first();
    return record || null;
  }

  /**
   * 创建导入记录
   */
  async createImportRecord(data: Omit<ExcelImport, 'id' | 'created_at' | 'completed_at'>): Promise<ExcelImport> {
    const [record] = await db('excel_imports')
      .insert({
        ...data,
        status: 'pending',
      })
      .returning('*');

    logger.info(`Import record created: ${record.file_name}`);
    return record;
  }

  /**
   * 更新导入记录
   */
  async updateImportRecord(id: string, data: Partial<ExcelImport>): Promise<ExcelImport> {
    const [record] = await db('excel_imports')
      .where('id', id)
      .update(data)
      .returning('*');

    if (!record) {
      throw new Error('Import record not found');
    }

    logger.info(`Import record updated: ${record.file_name}`);
    return record;
  }

  /**
   * 解析 Excel 文件
   */
  parseExcelFile(buffer: Buffer, sheetName?: string): any[] {
    try {
      // 验证文件大小
      if (!isValidFileSize(buffer.length, MAX_FILE_SIZE)) {
        throw new Error(`File size exceeds maximum limit of ${MAX_FILE_SIZE / 1024 / 1024}MB`);
      }

      // 验证文件不为空
      if (!buffer || buffer.length === 0) {
        throw new Error('Empty file');
      }

      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheet = sheetName ? workbook.Sheets[sheetName] : workbook.Sheets[workbook.SheetNames[0]];

      if (!sheet) {
        throw new Error('Sheet not found');
      }

      const data = XLSX.utils.sheet_to_json(sheet);

      // 验证行数
      if (data.length > MAX_ROWS) {
        throw new Error(`File contains too many rows (${data.length}). Maximum is ${MAX_ROWS}`);
      }

      return data;
    } catch (error: any) {
      logger.error('Excel parsing error:', error);
      throw new Error(`Failed to parse Excel file: ${error.message}`);
    }
  }

  /**
   * 导入运营数据
   */
  async importOperationalData(
    hospitalId: string,
    buffer: Buffer,
    userId?: string
  ): Promise<{ imported: number; failed: number; errors: any[] }> {
    let importRecord: ExcelImport | null = null;
    const trx = await db.transaction();

    try {
      // 创建导入记录
      importRecord = await trx('excel_imports')
        .insert({
          hospital_id: hospitalId,
          file_name: `operational_data_${Date.now()}.xlsx`,
          import_type: 'operational_data',
          status: 'processing',
          imported_rows: 0,
          created_by: userId,
        })
        .returning('*')
        .then(rows => rows[0]);

      if (!importRecord) {
        throw new Error('Failed to create import record');
      }

      // 解析 Excel 文件
      const data = this.parseExcelFile(buffer);

      let imported = 0;
      let failed = 0;
      const errors: any[] = [];

      // 导入数据
      for (const row of data) {
        try {
          // 验证必需字段
          if (!row.module_id || !row.hospital_id || !row.date) {
            throw new Error('Missing required fields: module_id, hospital_id, date');
          }

          // 验证数值字段
          const yesterdayUsage = parseInt(row.yesterday_usage) || 0;
          const lastWeekUsage = parseInt(row.last_week_usage) || 0;

          if (yesterdayUsage < 0 || lastWeekUsage < 0) {
            throw new Error('Usage values cannot be negative');
          }

          // 插入或更新数据
          const existing = await trx('operational_data')
            .where('module_id', row.module_id)
            .where('date', row.date)
            .first();

          if (existing) {
            await trx('operational_data')
              .where('id', existing.id)
              .update({
                yesterday_usage: yesterdayUsage,
                last_week_usage: lastWeekUsage,
              });
          } else {
            await trx('operational_data').insert({
              module_id: row.module_id,
              hospital_id: row.hospital_id,
              date: row.date,
              yesterday_usage: yesterdayUsage,
              last_week_usage: lastWeekUsage,
            });
          }

          imported++;
        } catch (error: any) {
          failed++;
          errors.push({
            row,
            error: error.message,
          });
          logger.warn(`Row import failed: ${error.message}`);
        }
      }

      // 更新导入记录
      await trx('excel_imports')
        .where('id', importRecord.id)
        .update({
          status: failed > 0 ? 'completed_with_errors' : 'completed',
          imported_rows: imported,
          failed_rows: failed,
          completed_at: new Date(),
        });

      // 提交事务
      await trx.commit();

      logger.info(`Operational data import completed: ${imported} imported, ${failed} failed`);
      return { imported, failed, errors };
    } catch (error: any) {
      // 回滚事务
      await trx.rollback();

      // 更新导入记录为失败
      if (importRecord) {
        try {
          await db('excel_imports')
            .where('id', importRecord.id)
            .update({
              status: 'failed',
              completed_at: new Date(),
            });
        } catch (updateError) {
          logger.error('Failed to update import record status:', updateError);
        }
      }

      logger.error('Operational data import error:', error);
      throw error;
    }
  }

  /**
   * 导入时间统计
   */
  async importTimeStatistics(
    hospitalId: string,
    buffer: Buffer,
    userId?: string
  ): Promise<{ imported: number; failed: number; errors: any[] }> {
    try {
      // 创建导入记录
      const importRecord = await this.createImportRecord({
        hospital_id: hospitalId,
        file_name: `time_statistics_${Date.now()}.xlsx`,
        import_type: 'time_statistics',
        status: 'processing',
        imported_rows: 0,
        created_by: userId,
      });

      // 解析 Excel 文件
      const data = this.parseExcelFile(buffer);

      let imported = 0;
      let failed = 0;
      const errors: any[] = [];

      // 导入数据
      for (const row of data) {
        try {
          // 验证必需字段
          if (!row.hospital_id || !row.year || !row.week_number) {
            throw new Error('Missing required fields: hospital_id, year, week_number');
          }

          // 插入或更新数据
          const existing = await db('time_statistics')
            .where('hospital_id', row.hospital_id)
            .where('module_id', row.module_id || null)
            .where('year', row.year)
            .where('week_number', row.week_number)
            .first();

          if (existing) {
            await db('time_statistics')
              .where('id', existing.id)
              .update({
                time_spent_hours: row.time_spent_hours || 0,
                description: row.description,
              });
          } else {
            await db('time_statistics').insert({
              hospital_id: row.hospital_id,
              module_id: row.module_id,
              year: row.year,
              week_number: row.week_number,
              time_spent_hours: row.time_spent_hours || 0,
              description: row.description,
            });
          }

          imported++;
        } catch (error: any) {
          failed++;
          errors.push({
            row,
            error: error.message,
          });
        }
      }

      // 更新导入记录
      await this.updateImportRecord(importRecord.id, {
        status: 'completed',
        imported_rows: imported,
        completed_at: new Date(),
      });

      logger.info(`Time statistics import completed: ${imported} imported, ${failed} failed`);
      return { imported, failed, errors };
    } catch (error: any) {
      logger.error('Time statistics import error:', error);
      throw error;
    }
  }

  /**
   * 获取导入历史
   */
  async getImportHistory(hospitalId: string, limit: number = 20): Promise<ExcelImport[]> {
    const records = await db('excel_imports')
      .where('hospital_id', hospitalId)
      .orderBy('created_at', 'desc')
      .limit(limit);

    return records;
  }
}

export const excelImportService = new ExcelImportService();
