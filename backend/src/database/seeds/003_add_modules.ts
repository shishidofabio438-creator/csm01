import type { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';

export async function seed(knex: Knex): Promise<void> {
  // 检查是否已有模块数据
  const existingModules = await knex('modules').count('* as count').first();
  if (existingModules && Number(existingModules.count) > 0) {
    console.log('Modules already exist, skipping seed...');
    return;
  }

  // 获取所有医院
  const hospitals = await knex('hospitals').select('id', 'name');
  if (hospitals.length === 0) {
    console.log('No hospitals found, skipping module seed...');
    return;
  }

  // 模块定义（与 module_field_configs 表中的模块名称保持一致）
  const moduleDefinitions = [
    { name: '预问诊', description: '患者预问诊系统，支持科室入口点击、问询、完成预问诊等数据录入' },
    { name: '分导诊', description: '智能分导诊系统，支持使用量、点击量、对话量、挂号量等数据录入' },
    { name: '智慧检验', description: '智能检验系统，支持AI解读、转诊等数据录入' },
    { name: '门诊病历生成', description: '门诊病历生成系统，支持病历使用量统计' },
    { name: '住院病历质控', description: '住院病历质量控制系统，支持入院记录、首次病程、出院记录等数据录入' },
    { name: '病情分析', description: '病情分析系统，支持疾病分析、用药记录、手术记录等数据录入' },
    { name: '住院病历生成', description: '住院病历生成系统，支持入院记录、首程记录、出院记录、疾病证明书等数据录入' },
    { name: 'AI总检', description: 'AI总检系统，支持总检报告生成、词条生成等数据录入' },
  ];

  // 模块状态选项
  const moduleStatuses = [
    '运营中', '试运营', '运营调试', '期初排查', '实施交付', '已立项'
  ];

  const modules: any[] = [];
  const today = new Date();

  // 为每个医院随机分配 1-3 个模块
  for (const hospital of hospitals) {
    // 随机选择 1-3 个模块
    const numModules = Math.floor(Math.random() * 3) + 1;
    const shuffledModules = [...moduleDefinitions].sort(() => Math.random() - 0.5);
    const selectedModules = shuffledModules.slice(0, numModules);

    for (const moduleDef of selectedModules) {
      // 随机选择状态
      const status = moduleStatuses[Math.floor(Math.random() * moduleStatuses.length)];

      // 随机生成开始日期（过去 6 个月内）
      const startDate = new Date(today);
      startDate.setMonth(startDate.getMonth() - Math.floor(Math.random() * 6));

      modules.push({
        id: uuidv4(),
        hospital_id: hospital.id,
        name: moduleDef.name,
        status: status,
        start_date: startDate.toISOString().split('T')[0],
        acceptance_status: status === '运营中' ? 'accepted' : 'pending',
        created_at: new Date(),
        updated_at: new Date(),
      });
    }
  }

  // 批量插入模块
  await knex('modules').insert(modules);

  console.log(`Inserted ${modules.length} modules for ${hospitals.length} hospitals`);
}
