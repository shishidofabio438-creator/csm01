import type { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';

export async function up(knex: Knex): Promise<void> {
  // 添加"部分运营中"状态
  const exists = await knex('operation_statuses').where('value', '部分运营中').first();
  if (!exists) {
    await knex('operation_statuses').insert({
      id: uuidv4(),
      value: '部分运营中',
      label: '部分运营中',
      color: 'bg-blue-500/20 text-blue-600 border-blue-500/50',
      color_key: 'blue',
      is_system: true,
      sort_order: 1.5, // 排在"运营中"和"排期中"之间
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  await knex('operation_statuses').where('value', '部分运营中').delete();
}
