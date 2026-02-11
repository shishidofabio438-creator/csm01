import mysql from 'mysql2/promise';

async function checkDatabase() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'hospital_db'
  });

  try {
    const [rows] = await connection.execute(`
      SELECT category, category_label, COUNT(*) as field_count
      FROM hospital_baseline_configs
      GROUP BY category, category_label
      ORDER BY category
    `);
    
    console.log('\n=== 医院基线字段配置统计 ===\n');
    rows.forEach(row => {
      console.log(`${row.category_label} (${row.category}): ${row.field_count}个字段`);
    });
    
    console.log('\n=== 所有字段详情 ===\n');
    const [allFields] = await connection.execute(`
      SELECT category, category_label, field_key, field_label, is_system
      FROM hospital_baseline_configs
      ORDER BY category, sort_order
    `);
    
    let currentCategory = '';
    allFields.forEach(field => {
      if (field.category !== currentCategory) {
        console.log(`\n【${field.category_label}】`);
        currentCategory = field.category;
      }
      console.log(`  - ${field.field_label} (${field.field_key}) ${field.is_system ? '[系统]' : '[自定义]'}`);
    });
    
  } finally {
    await connection.end();
  }
}

checkDatabase().catch(console.error);
