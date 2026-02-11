import knex from 'knex';

const db = knex({
  client: 'mysql2',
  connection: {
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: '',
    database: 'hospital_db'
  }
});

async function checkBaselineData() {
  console.log('检查基线数据...\n');

  try {
    // 查看基线数据表结构
    console.log('=== hospital_baseline_configs 表结构 ===');
    const columns = await db.raw('DESCRIBE hospital_baseline_configs');
    columns[0].forEach(col => {
      console.log(`  - ${col.Field} (${col.Type})`);
    });

    // 查看基线数据示例
    console.log('\n=== 基线数据示例 ===');
    const baselines = await db('hospital_baseline_configs')
      .limit(3)
      .select('*');
    
    baselines.forEach(b => {
      console.log(`\n医院ID: ${b.hospital_id}`);
      console.log(`模块: ${b.module_name}`);
      console.log(`基线数据:`, JSON.parse(b.baseline_data || '{}'));
    });

    console.log('\n检查完成！');
  } catch (error) {
    console.error('检查失败:', error);
  } finally {
    await db.destroy();
  }
}

checkBaselineData();
