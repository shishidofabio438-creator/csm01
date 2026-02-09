import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('bugs', (table) => {
    table.string('module_name', 100).nullable().after('module_id');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('bugs', (table) => {
    table.dropColumn('module_name');
  });
}
