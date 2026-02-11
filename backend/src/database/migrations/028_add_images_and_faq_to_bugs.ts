import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('bugs', (table) => {
    table.text('images').nullable().comment('Bug截图URL列表，JSON格式');
    table.uuid('faq_id').nullable().comment('关联的FAQ ID');
    table.foreign('faq_id').references('id').inTable('faqs').onDelete('SET NULL');
    table.index('faq_id');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('bugs', (table) => {
    table.dropForeign(['faq_id']);
    table.dropColumn('images');
    table.dropColumn('faq_id');
  });
}
