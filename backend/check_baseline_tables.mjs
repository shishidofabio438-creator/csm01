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

async function checkTables() {
  console.log('查找基线相关的表...\n');

  try {
    const tables = await db.raw('SHOW TABLES');
    const tableNames = tables[0].map(t => Object.values(t)[0]);
    
    console.log('所有表:');
    tableNames.forEach(name => {
      if (name.includes('baseline') || name.includes('hospital')) {
        console.log(`  - ${name}`);
      }
    });

    // 查看 hospital_baselines 表
    if (tableNames.includes('hospital_baselines')) {
      console.log('\n=== hospital_baselines 表结构 ===');
      const columns = await db.raw('DESCRIBE hospital_baselines');
      columns[0].forEach(col => {
        console.log(`  - ${col.Field} (${col.Type})`);
      });

      console.log('\n=== hospital_baselines 数据示例 ===');
      const data = await db('hospital_baselines').limit(2);
      data.forEach(d => {
        console.log(`\n医院ID: ${d.hospital_id}`);
        console.log(`模块: ${d.module_name}`);
        console.log(`基线数据:`, d.baseline_data);
      });
    }

    console.log('\n检查完成！');
  } catch (error) {
    console.error('检查失败:', error);
  } finally {
    await db.destroy();
  }
}

checkTables();
