import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 创建区域表
  await knex.schema.createTable('regions', (table) => {
    table.uuid('id').primary();
    table.string('name', 100).unique().notNullable();
    table.string('description', 255);
    table.integer('sort_order').defaultTo(0);
    table.boolean('is_active').defaultTo(true);
    table.timestamps(true, true);
  });

  await knex.schema.table('regions', (table) => {
    table.index('name');
    table.index('is_active');
  });

  // 创建省份表
  await knex.schema.createTable('provinces', (table) => {
    table.uuid('id').primary();
    table.string('name', 100).unique().notNullable();
    table.string('pinyin', 100); // 拼音，用于搜索
    table.enum('type', ['domestic', 'overseas']).defaultTo('domestic');
    table.uuid('region_id').references('id').inTable('regions').onDelete('SET NULL');
    table.integer('sort_order').defaultTo(0);
    table.boolean('is_active').defaultTo(true);
    table.timestamps(true, true);
  });

  await knex.schema.table('provinces', (table) => {
    table.index('name');
    table.index('region_id');
    table.index('type');
    table.index('is_active');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('provinces');
  await knex.schema.dropTableIfExists('regions');
}
