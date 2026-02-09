import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 先删除可能存在的表（处理之前失败的迁移）
  await knex.schema.dropTableIfExists('module_weekly_data');
  await knex.schema.dropTableIfExists('hospital_baselines');

  // 创建医院基线数据表
  await knex.schema.createTable('hospital_baselines', (table) => {
    table.uuid('id').primary();
    table.uuid('hospital_id').notNullable().references('id').inTable('hospitals').onDelete('CASCADE');
    table.string('module_name', 100).notNullable(); // 预问诊/分导诊/慧检/病历生成
    table.integer('daily_registration').notNullable().defaultTo(0); // 日均挂号量
    table.integer('weekly_registration').notNullable().defaultTo(0); // 周挂号量
    table.integer('monthly_registration').notNullable().defaultTo(0); // 月挂号量
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    table.unique(['hospital_id', 'module_name'], { indexName: 'baseline_hospital_module_unique' });
  });

  await knex.schema.table('hospital_baselines', (table) => {
    table.index('hospital_id', 'baseline_hospital_idx');
    table.index('module_name', 'baseline_module_idx');
  });

  // 创建周运营数据表
  await knex.schema.createTable('module_weekly_data', (table) => {
    table.uuid('id').primary();
    table.uuid('hospital_id').notNullable().references('id').inTable('hospitals').onDelete('CASCADE');
    table.string('module_name', 100).notNullable();
    table.integer('year').notNullable();
    table.integer('week_number').notNullable(); // 1-52
    table.integer('department_clicks').defaultTo(0); // 科室点击量
    table.decimal('usage_rate', 5, 2).defaultTo(0); // 使用率 %
    table.integer('inquiry_count').defaultTo(0); // 问询量
    table.decimal('fill_rate', 5, 2).defaultTo(0); // 填写率 %
    table.integer('completed_count').defaultTo(0); // 完成人数
    table.decimal('completion_rate', 5, 2).defaultTo(0); // 完成率 %
    table.uuid('created_by').references('id').inTable('users').onDelete('SET NULL');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    table.unique(['hospital_id', 'module_name', 'year', 'week_number'], { indexName: 'weekly_data_unique' });
  });

  await knex.schema.table('module_weekly_data', (table) => {
    table.index('hospital_id', 'weekly_hospital_idx');
    table.index('module_name', 'weekly_module_idx');
    table.index(['year', 'week_number'], 'weekly_year_week_idx');
    table.index('created_by', 'weekly_created_by_idx');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('module_weekly_data');
  await knex.schema.dropTableIfExists('hospital_baselines');
}
