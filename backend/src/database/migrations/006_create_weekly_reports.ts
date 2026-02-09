import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 创建周报表
  await knex.schema.createTable('weekly_reports', (table) => {
    table.uuid('id').primary();
    table.uuid('hospital_id').notNullable().references('id').inTable('hospitals').onDelete('CASCADE');
    table.uuid('author_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.integer('year').notNullable();
    table.integer('week_number').notNullable();
    table.text('content').notNullable();
    table.enum('status', ['draft', 'submitted', 'approved', 'rejected']).defaultTo('draft');
    table.uuid('reviewer_id').nullable().references('id').inTable('users').onDelete('SET NULL');
    table.timestamp('reviewed_at').nullable();
    table.text('review_comment').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());

    // 每个医院每周只能有一份周报
    table.unique(['hospital_id', 'year', 'week_number']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('weekly_reports');
}
