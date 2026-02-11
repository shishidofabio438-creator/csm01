const knex = require('knex');
const knexConfig = require('./knexfile.js');

const db = knex(knexConfig.development);

async function checkConfigs() {
  try {
    const configs = await db('hospital_baseline_configs')
      .select('category', 'category_label')
      .count('* as count')
      .groupBy('category', 'category_label')
      .orderBy('category');
    
    console.log('\n=== 医院基线字段配置统计 ===\n');
    configs.forEach(row => {
      console.log(`${row.category_label} (${row.category}): ${row.count}个字段`);
    });
    
    console.log('\n=== 所有字段详情 ===\n');
    const allConfigs = await db('hospital_baseline_configs')
      .select('category', 'category_label', 'field_key', 'field_label', 'is_system')
      .orderBy(['category', 'sort_order']);
    
    let currentCategory = '';
    allConfigs.forEach(config => {
      if (config.category !== currentCategory) {
        console.log(`\n【${config.category_label}】`);
        currentCategory = config.category;
      }
      console.log(`  - ${config.field_label} (${config.field_key}) ${config.is_system ? '[系统]' : '[自定义]'}`);
    });
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await db.destroy();
  }
}

checkConfigs();
