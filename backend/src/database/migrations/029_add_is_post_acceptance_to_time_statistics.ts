import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.table('time_statistics', (table) => {
    table.boolean('is_post_acceptance').defaultTo(false).notNullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.table('time_statistics', (table) => {
    table.dropColumn('is_post_acceptance');
  });
}
