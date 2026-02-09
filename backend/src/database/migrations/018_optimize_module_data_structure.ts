import type { Knex } from 'knex';

/**
 * 优化模块数据结构，为数据看板做准备
 *
 * 数据结构说明：
 * 1. module_field_configs - 字段配置表（全局配置，定义每个模块有哪些字段）
 * 2. module_data - 模块数据表（存储每个医院每个模块的实际数据）
 *    - 基线数据：每个医院每个模块只有一条记录
 *    - 周数据：每个医院每个模块每周一条记录
 *
 * 数据关系：
 * - 一个医院可以有多个模块
 * - 每个模块有自己的字段配置（baseline 和 weekly）
 * - 每个医院的每个模块有一条基线数据
 * - 每个医院的每个模块每周有一条周数据
 */
export async function up(knex: Knex): Promise<void> {
  // 1. 为 module_data 表添加唯一约束，确保数据不重复
  // 基线数据：hospital_id + module_name + data_type='baseline' 唯一
  // 周数据：hospital_id + module_name + data_type='weekly' + year + week_number 唯一

  // 检查是否已存在唯一索引
  const hasBaselineIndex = await knex.schema.hasTable('module_data').then(async (exists) => {
    if (!exists) return false;
    const indexes = await knex.raw(`SHOW INDEX FROM module_data WHERE Key_name = 'idx_module_data_baseline_unique'`);
    return indexes[0]?.length > 0;
  });

  if (!hasBaselineIndex) {
    // 先清理可能存在的重复基线数据（保留最新的）
    const duplicateBaselines = await knex.raw(`
      SELECT hospital_id, module_name, COUNT(*) as cnt
      FROM module_data
      WHERE data_type = 'baseline'
      GROUP BY hospital_id, module_name
      HAVING cnt > 1
    `);

    for (const dup of duplicateBaselines[0] || []) {
      // 保留最新的一条，删除其他的
      const records = await knex('module_data')
        .where('hospital_id', dup.hospital_id)
        .where('module_name', dup.module_name)
        .where('data_type', 'baseline')
        .orderBy('updated_at', 'desc');

      if (records.length > 1) {
        const idsToDelete = records.slice(1).map((r: any) => r.id);
        await knex('module_data').whereIn('id', idsToDelete).delete();
      }
    }

    // 清理可能存在的重复周数据
    const duplicateWeekly = await knex.raw(`
      SELECT hospital_id, module_name, year, week_number, COUNT(*) as cnt
      FROM module_data
      WHERE data_type = 'weekly'
      GROUP BY hospital_id, module_name, year, week_number
      HAVING cnt > 1
    `);

    for (const dup of duplicateWeekly[0] || []) {
      const records = await knex('module_data')
        .where('hospital_id', dup.hospital_id)
        .where('module_name', dup.module_name)
        .where('data_type', 'weekly')
        .where('year', dup.year)
        .where('week_number', dup.week_number)
        .orderBy('updated_at', 'desc');

      if (records.length > 1) {
        const idsToDelete = records.slice(1).map((r: any) => r.id);
        await knex('module_data').whereIn('id', idsToDelete).delete();
      }
    }

    // 添加唯一索引
    await knex.schema.alterTable('module_data', (table) => {
      // 基线数据唯一索引（使用部分索引模拟，MySQL 不支持部分索引，使用触发器或应用层保证）
      table.index(['hospital_id', 'module_name', 'data_type'], 'idx_module_data_baseline_unique');
    });
  }

  // 2. 添加数据统计视图（用于数据看板）
  // 注意：MySQL 视图创建
  await knex.raw(`
    CREATE OR REPLACE VIEW v_module_baseline_summary AS
    SELECT
      h.id as hospital_id,
      h.name as hospital_name,
      h.province,
      h.region,
      md.module_name,
      md.data as baseline_data,
      md.created_at,
      md.updated_at
    FROM hospitals h
    LEFT JOIN module_data md ON h.id = md.hospital_id AND md.data_type = 'baseline'
    ORDER BY h.name, md.module_name
  `);

  await knex.raw(`
    CREATE OR REPLACE VIEW v_module_weekly_summary AS
    SELECT
      h.id as hospital_id,
      h.name as hospital_name,
      h.province,
      h.region,
      md.module_name,
      md.year,
      md.week_number,
      md.data as weekly_data,
      md.created_at,
      md.updated_at
    FROM hospitals h
    LEFT JOIN module_data md ON h.id = md.hospital_id AND md.data_type = 'weekly'
    ORDER BY h.name, md.module_name, md.year DESC, md.week_number DESC
  `);

  // 3. 创建数据看板汇总表（定期更新，提高查询性能）
  const hasDashboardTable = await knex.schema.hasTable('module_dashboard_stats');
  if (!hasDashboardTable) {
    await knex.schema.createTable('module_dashboard_stats', (table) => {
      table.uuid('id').primary();
      table.uuid('hospital_id').notNullable().references('id').inTable('hospitals').onDelete('CASCADE');
      table.string('module_name', 100).notNullable();
      table.integer('year').notNullable();
      table.integer('week_number').notNullable();

      // 通用统计字段
      table.decimal('usage_rate', 10, 2).nullable().comment('使用率');
      table.decimal('completion_rate', 10, 2).nullable().comment('完成率');
      table.integer('total_count').nullable().comment('总量');
      table.integer('success_count').nullable().comment('成功量');

      // 趋势数据
      table.decimal('usage_rate_change', 10, 2).nullable().comment('使用率环比变化');
      table.decimal('completion_rate_change', 10, 2).nullable().comment('完成率环比变化');

      table.timestamps(true, true);

      // 唯一约束
      table.unique(['hospital_id', 'module_name', 'year', 'week_number'], { indexName: 'idx_dashboard_stats_unique' });

      // 索引
      table.index(['year', 'week_number'], 'idx_dashboard_stats_period');
      table.index(['module_name'], 'idx_dashboard_stats_module');
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  // 删除视图
  await knex.raw('DROP VIEW IF EXISTS v_module_weekly_summary');
  await knex.raw('DROP VIEW IF EXISTS v_module_baseline_summary');

  // 删除汇总表
  await knex.schema.dropTableIfExists('module_dashboard_stats');

  // 删除索引（如果存在）
  try {
    await knex.schema.alterTable('module_data', (table) => {
      table.dropIndex(['hospital_id', 'module_name', 'data_type'], 'idx_module_data_baseline_unique');
    });
  } catch (e) {
    // 索引可能不存在
  }
}
