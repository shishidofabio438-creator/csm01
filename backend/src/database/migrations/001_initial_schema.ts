import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 创建用户表
  await knex.schema.createTable('users', (table) => {
    table.uuid('id').primary();
    table.string('name', 255).notNullable();
    table.string('email', 255).unique().notNullable();
    table.string('password_hash', 255).notNullable();
    table.enum('role', ['admin', 'manager', 'csm', 'faq_reviewer']).notNullable();
    table.string('region', 100);
    table.string('avatar_url', 500);
    table.timestamps(true, true);
  });

  await knex.schema.table('users', (table) => {
    table.index('email');
    table.index('role');
    table.index('region');
  });

  // 创建医院表
  await knex.schema.createTable('hospitals', (table) => {
    table.uuid('id').primary();
    table.string('name', 255).unique().notNullable();
    table.string('province', 100).notNullable();
    table.string('region', 100).notNullable();
    table.uuid('manager_id').references('id').inTable('users').onDelete('SET NULL');
    table.enum('health_level', ['green', 'yellow', 'red']).defaultTo('green');
    table.timestamps(true, true);
  });

  await knex.schema.table('hospitals', (table) => {
    table.index('region');
    table.index('province');
    table.index('manager_id');
    table.index('health_level');
  });

  // 创建业务模块表
  await knex.schema.createTable('modules', (table) => {
    table.uuid('id').primary();
    table.uuid('hospital_id').notNullable().references('id').inTable('hospitals').onDelete('CASCADE');
    table.string('name', 255).notNullable();
    table.enum('status', [
      '运营中', '试运营', '运营调试', '期初排查', '实施交付',
      '暂停', '挂起', '运营回复-回复商务', '运营回复-回复实施', '已立项'
    ]).notNullable();
    table.text('reject_reason');
    table.date('start_date').notNullable();
    table.enum('acceptance_status', ['accepted', 'pending', 'not_started']).defaultTo('pending');
    table.timestamps(true, true);
    table.unique(['hospital_id', 'name']);
  });

  await knex.schema.table('modules', (table) => {
    table.index('hospital_id');
    table.index('status');
    table.index('acceptance_status');
  });

  // 创建运营数据表
  await knex.schema.createTable('operational_data', (table) => {
    table.uuid('id').primary();
    table.uuid('module_id').notNullable().references('id').inTable('modules').onDelete('CASCADE');
    table.uuid('hospital_id').notNullable().references('id').inTable('hospitals').onDelete('CASCADE');
    table.date('date').notNullable();
    table.integer('yesterday_usage').defaultTo(0);
    table.integer('last_week_usage').defaultTo(0);
    table.timestamps(true, true);
    table.unique(['module_id', 'date']);
  });

  await knex.schema.table('operational_data', (table) => {
    table.index('module_id');
    table.index('hospital_id');
    table.index('date');
  });

  // 创建运营日志表
  await knex.schema.createTable('operation_logs', (table) => {
    table.uuid('id').primary();
    table.uuid('hospital_id').notNullable().references('id').inTable('hospitals').onDelete('CASCADE');
    table.date('date').notNullable();
    table.text('content').notNullable();
    table.uuid('operator_id').references('id').inTable('users').onDelete('SET NULL');
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.table('operation_logs', (table) => {
    table.index('hospital_id');
    table.index('date');
  });

  // 创建时间统计表
  await knex.schema.createTable('time_statistics', (table) => {
    table.uuid('id').primary();
    table.uuid('hospital_id').notNullable().references('id').inTable('hospitals').onDelete('CASCADE');
    table.uuid('module_id').references('id').inTable('modules').onDelete('CASCADE');
    table.integer('year').notNullable();
    table.integer('week_number').notNullable();
    table.decimal('time_spent_hours', 10, 2).defaultTo(0);
    table.text('description');
    table.timestamps(true, true);
    table.unique(['hospital_id', 'module_id', 'year', 'week_number']);
  });

  await knex.schema.table('time_statistics', (table) => {
    table.index('hospital_id');
    table.index('module_id');
    table.index(['year', 'week_number']);
  });

  // 创建常见问题表
  await knex.schema.createTable('faqs', (table) => {
    table.uuid('id').primary();
    table.string('title', 500).notNullable();
    table.text('content').notNullable();
    table.string('category', 100);
    table.enum('status', ['draft', 'published', 'archived']).defaultTo('draft');
    table.uuid('created_by').references('id').inTable('users').onDelete('SET NULL');
    table.uuid('reviewed_by').references('id').inTable('users').onDelete('SET NULL');
    table.timestamps(true, true);
  });

  await knex.schema.table('faqs', (table) => {
    table.index('status');
    table.index('category');
    table.index('created_by');
  });

  // 创建缺陷表
  await knex.schema.createTable('bugs', (table) => {
    table.uuid('id').primary();
    table.uuid('hospital_id').notNullable().references('id').inTable('hospitals').onDelete('CASCADE');
    table.uuid('module_id').references('id').inTable('modules').onDelete('CASCADE');
    table.string('title', 500).notNullable();
    table.text('description');
    table.enum('priority', ['high', 'medium', 'low']).notNullable();
    table.enum('status', ['open', 'in_progress', 'resolved', 'closed']).notNullable();
    table.uuid('assigned_to').references('id').inTable('users').onDelete('SET NULL');
    table.uuid('created_by').references('id').inTable('users').onDelete('SET NULL');
    table.timestamps(true, true);
  });

  await knex.schema.table('bugs', (table) => {
    table.index('hospital_id');
    table.index('module_id');
    table.index('status');
    table.index('priority');
    table.index('assigned_to');
  });

  // 创建Excel导入记录表
  await knex.schema.createTable('excel_imports', (table) => {
    table.uuid('id').primary();
    table.uuid('hospital_id').notNullable().references('id').inTable('hospitals').onDelete('CASCADE');
    table.string('file_name', 500).notNullable();
    table.string('import_type', 100).notNullable();
    table.enum('status', ['pending', 'processing', 'completed', 'failed']).notNullable();
    table.text('error_message');
    table.integer('imported_rows').defaultTo(0);
    table.uuid('created_by').references('id').inTable('users').onDelete('SET NULL');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('completed_at');
  });

  await knex.schema.table('excel_imports', (table) => {
    table.index('hospital_id');
    table.index('status');
    table.index('created_at');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('excel_imports');
  await knex.schema.dropTableIfExists('bugs');
  await knex.schema.dropTableIfExists('faqs');
  await knex.schema.dropTableIfExists('time_statistics');
  await knex.schema.dropTableIfExists('operation_logs');
  await knex.schema.dropTableIfExists('operational_data');
  await knex.schema.dropTableIfExists('modules');
  await knex.schema.dropTableIfExists('hospitals');
  await knex.schema.dropTableIfExists('users');
}
