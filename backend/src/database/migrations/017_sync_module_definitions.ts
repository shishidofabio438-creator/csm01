import type { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';

/**
 * 同步模块定义列表，确保与 module_field_configs 表中的模块名称一致
 *
 * 8个标准模块：
 * 1. 预问诊
 * 2. 分导诊
 * 3. 智慧检验
 * 4. 门诊病历生成
 * 5. 住院病历质控
 * 6. 病情分析
 * 7. 住院病历生成
 * 8. AI总检
 */
export async function up(knex: Knex): Promise<void> {
  // 先检查并创建 module_definitions 表
  const hasTable = await knex.schema.hasTable('module_definitions');
  if (!hasTable) {
    await knex.schema.createTable('module_definitions', (table) => {
      table.uuid('id').primary();
      table.string('name', 255).unique().notNullable();
      table.text('description');
      table.integer('sort_order').defaultTo(0);
      table.timestamps(true, true);
    });
    console.log('Created module_definitions table');
  }

  // 标准模块定义（与 module_field_configs 保持一致）
  const standardModules = [
    { name: '预问诊', description: '患者预问诊系统，支持科室入口点击、问询、完成预问诊等数据录入', sort_order: 1 },
    { name: '分导诊', description: '智能分导诊系统，支持使用量、点击量、对话量、挂号量等数据录入', sort_order: 2 },
    { name: '智慧检验', description: '智能检验系统，支持AI解读、转诊等数据录入', sort_order: 3 },
    { name: '门诊病历生成', description: '门诊病历生成系统，支持病历使用量统计', sort_order: 4 },
    { name: '住院病历质控', description: '住院病历质量控制系统，支持入院记录、首次病程、出院记录等数据录入', sort_order: 5 },
    { name: '病情分析', description: '病情分析系统，支持疾病分析、用药记录、手术记录等数据录入', sort_order: 6 },
    { name: '住院病历生成', description: '住院病历生成系统，支持入院记录、首程记录、出院记录、疾病证明书等数据录入', sort_order: 7 },
    { name: 'AI总检', description: 'AI总检系统，支持总检报告生成、词条生成等数据录入', sort_order: 8 },
  ];

  // 获取现有模块定义
  const existingModules = await knex('module_definitions').select('id', 'name');
  const existingNames = new Set(existingModules.map((m: any) => m.name));

  // 添加缺失的模块
  for (const module of standardModules) {
    if (!existingNames.has(module.name)) {
      await knex('module_definitions').insert({
        id: uuidv4(),
        name: module.name,
        description: module.description,
        sort_order: module.sort_order,
      });
      console.log(`Added module definition: ${module.name}`);
    } else {
      // 更新已存在模块的描述和排序
      await knex('module_definitions')
        .where('name', module.name)
        .update({
          description: module.description,
          sort_order: module.sort_order,
          updated_at: new Date(),
        });
      console.log(`Updated module definition: ${module.name}`);
    }
  }

  // 删除不在标准列表中的模块（如果没有关联数据）
  const standardNames = new Set(standardModules.map(m => m.name));
  for (const existing of existingModules) {
    if (!standardNames.has(existing.name)) {
      // 检查是否有关联的医院模块
      const linkedCount = await knex('modules')
        .where('name', existing.name)
        .count('* as count')
        .first();

      if (!linkedCount || Number(linkedCount.count) === 0) {
        await knex('module_definitions').where('id', existing.id).delete();
        console.log(`Deleted unused module definition: ${existing.name}`);
      } else {
        console.log(`Kept module definition "${existing.name}" - has ${linkedCount.count} linked hospitals`);
      }
    }
  }
}

export async function down(knex: Knex): Promise<void> {
  // 无法恢复删除的数据
  console.log('Cannot restore deleted module definitions in down migration');
}
