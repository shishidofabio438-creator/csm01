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

async function checkJoins() {
  console.log('检查数据库表结构和 JOIN 字段...\n');

  try {
    // 检查 time_statistics 表
    console.log('=== time_statistics 表 ===');
    const timeStatsColumns = await db.raw('DESCRIBE time_statistics');
    console.log('字段列表:');
    timeStatsColumns[0].forEach(col => {
      console.log(`  - ${col.Field} (${col.Type})`);
    });

    // 检查 hospitals 表
    console.log('\n=== hospitals 表 ===');
    const hospitalsColumns = await db.raw('DESCRIBE hospitals');
    console.log('字段列表:');
    hospitalsColumns[0].forEach(col => {
      console.log(`  - ${col.Field} (${col.Type})`);
    });

    // 检查 modules 表
    console.log('\n=== modules 表 ===');
    const modulesColumns = await db.raw('DESCRIBE modules');
    console.log('字段列表:');
    modulesColumns[0].forEach(col => {
      console.log(`  - ${col.Field} (${col.Type})`);
    });

    // 检查 weekly_reports 表
    console.log('\n=== weekly_reports 表 ===');
    const weeklyReportsColumns = await db.raw('DESCRIBE weekly_reports');
    console.log('字段列表:');
    weeklyReportsColumns[0].forEach(col => {
      console.log(`  - ${col.Field} (${col.Type})`);
    });

    // 检查 operation_logs 表
    console.log('\n=== operation_logs 表 ===');
    const operationLogsColumns = await db.raw('DESCRIBE operation_logs');
    console.log('字段列表:');
    operationLogsColumns[0].forEach(col => {
      console.log(`  - ${col.Field} (${col.Type})`);
    });

    // 检查 bugs 表
    console.log('\n=== bugs 表 ===');
    const bugsColumns = await db.raw('DESCRIBE bugs');
    console.log('字段列表:');
    bugsColumns[0].forEach(col => {
      console.log(`  - ${col.Field} (${col.Type})`);
    });

    console.log('\n检查完成！');
  } catch (error) {
    console.error('检查失败:', error);
  } finally {
    await db.destroy();
  }
}

checkJoins();
