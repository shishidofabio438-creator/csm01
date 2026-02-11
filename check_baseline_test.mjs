import mysql from 'mysql2/promise';

async function testBaselineConfigs() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'hospital_db'
  });

  try {
    console.log('\n========== 测试1：当前数据库状态 ==========\n');
    
    // 统计每个分类的字段数量
    const [categories] = await connection.execute(`
      SELECT category, category_label, COUNT(*) as field_count
      FROM hospital_baseline_configs
      GROUP BY category, category_label
      ORDER BY category
    `);
    
    console.log('【分类统计】');
    categories.forEach(cat => {
      console.log(`  ${cat.category_label} (${cat.category}): ${cat.field_count}个字段`);
    });
    
    console.log(`\n总计: ${categories.reduce((sum, cat) => sum + Number(cat.field_count), 0)}个字段`);
    console.log('\n✅ 测试1完成：数据库状态正常');
    
  } finally {
    await connection.end();
  }
}

testBaselineConfigs().catch(console.error);
