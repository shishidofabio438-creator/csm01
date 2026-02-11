import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('hospitals', (table) => {
    table.integer('health_score').unsigned().nullable().comment('健康分数(0-100)');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('hospitals', (table) => {
    table.dropColumn('health_score');
  });
}
