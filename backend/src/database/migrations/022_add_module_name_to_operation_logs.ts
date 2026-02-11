import type { Knex } from 'knex';

/**
 * 为operation_logs表添加module_name字段
 *
 * 运营日志需要关联到具体的模块，以便更好地追踪和管理
 */
export async function up(knex: Knex): Promise<void> {
  // 检查字段是否已存在
  const hasColumn = await knex.schema.hasColumn('operation_logs', 'module_name');

  if (!hasColumn) {
    await knex.schema.table('operation_logs', (table) => {
      table.string('module_name').nullable().comment('关联的模块名称');
    });

    console.log('Added module_name column to operation_logs table');
  } else {
    console.log('module_name column already exists in operation_logs table');
  }
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.table('operation_logs', (table) => {
    table.dropColumn('module_name');
  });

  console.log('Removed module_name column from operation_logs table');
}
