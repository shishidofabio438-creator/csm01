// 基础数据访问层
// 提供通用的CRUD操作

import db from '../database/connection';
import { v4 as uuidv4 } from 'uuid';
import { Knex } from 'knex';

export interface QueryFilters {
  limit?: number;
  offset?: number;
  orderBy?: string;
  orderDir?: 'asc' | 'desc';
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

export abstract class BaseRepository<T extends { id: string }> {
  protected tableName: string;
  protected db: Knex;

  constructor(tableName: string) {
    this.tableName = tableName;
    this.db = db;
  }

  /**
   * 获取所有记录
   */
  async findAll(filters?: QueryFilters): Promise<PaginatedResult<T>> {
    let query = this.db(this.tableName);

    const countResult = await query.clone().count('* as count').first();
    const total = Number(countResult?.count) || 0;

    if (filters?.orderBy) {
      query = query.orderBy(filters.orderBy, filters.orderDir || 'desc');
    } else {
      query = query.orderBy('created_at', 'desc');
    }

    const limit = filters?.limit || 50;
    const offset = filters?.offset || 0;

    const data = await query.limit(limit).offset(offset);

    return { data, total, limit, offset };
  }

  /**
   * 根据ID查找记录
   */
  async findById(id: string): Promise<T | null> {
    const record = await this.db(this.tableName).where('id', id).first();
    return record || null;
  }

  /**
   * 根据条件查找记录
   */
  async findBy(conditions: Partial<T>): Promise<T[]> {
    return this.db(this.tableName).where(conditions);
  }

  /**
   * 根据条件查找单条记录
   */
  async findOneBy(conditions: Partial<T>): Promise<T | null> {
    const record = await this.db(this.tableName).where(conditions).first();
    return record || null;
  }

  /**
   * 创建记录
   */
  async create(data: Omit<T, 'id' | 'created_at' | 'updated_at'>): Promise<T> {
    const id = uuidv4();
    await this.db(this.tableName).insert({
      id,
      ...data,
    });

    // MySQL 不支持 returning，需要单独查询
    const record = await this.db(this.tableName).where('id', id).first();
    return record;
  }

  /**
   * 更新记录
   */
  async update(id: string, data: Partial<T>): Promise<T> {
    const updated = await this.db(this.tableName)
      .where('id', id)
      .update({
        ...data,
        updated_at: new Date(),
      });

    if (!updated) {
      throw new Error(`${this.tableName} record not found`);
    }

    const record = await this.db(this.tableName).where('id', id).first();
    return record;
  }

  /**
   * 删除记录
   */
  async delete(id: string): Promise<boolean> {
    const result = await this.db(this.tableName).where('id', id).delete();
    return result > 0;
  }

  /**
   * 批量创建
   */
  async createMany(dataList: Omit<T, 'id' | 'created_at' | 'updated_at'>[]): Promise<T[]> {
    const records = dataList.map(data => ({
      id: uuidv4(),
      ...data,
    }));

    await this.db(this.tableName).insert(records);

    const ids = records.map(r => r.id);
    return this.db(this.tableName).whereIn('id', ids);
  }

  /**
   * 批量删除
   */
  async deleteMany(ids: string[]): Promise<number> {
    return this.db(this.tableName).whereIn('id', ids).delete();
  }

  /**
   * 统计记录数
   */
  async count(conditions?: Partial<T>): Promise<number> {
    let query = this.db(this.tableName);
    if (conditions) {
      query = query.where(conditions);
    }
    const result = await query.count('* as count').first();
    return Number(result?.count) || 0;
  }

  /**
   * 检查记录是否存在
   */
  async exists(id: string): Promise<boolean> {
    const record = await this.db(this.tableName).where('id', id).first();
    return !!record;
  }

  /**
   * 获取原始查询构建器
   */
  protected query(): Knex.QueryBuilder {
    return this.db(this.tableName);
  }
}
