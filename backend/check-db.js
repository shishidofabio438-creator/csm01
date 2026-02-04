import db from './dist/database/connection.js';

async function checkDatabase() {
  try {
    // 检查数据库连接
    await db.raw('SELECT 1');
    console.log('✓ 数据库连接成功');
    
    // 获取所有表
    const tables = await db.raw('SHOW TABLES');
    console.log('\n✓ 数据库中的表：');
    tables[0].forEach(table => {
      const tableName = Object.values(table)[0];
      console.log(`  - ${tableName}`);
    });
    
    // 获取数据库信息
    const dbInfo = await db.raw('SELECT DATABASE()');
    console.log(`\n✓ 当前数据库：${dbInfo[0][0]['DATABASE()']}`);
    
    process.exit(0);
  } catch (error) {
    console.error('✗ 错误:', error.message);
    process.exit(1);
  }
}

checkDatabase();
