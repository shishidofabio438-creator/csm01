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

async function checkTimeStatistics() {
  console.log('检查 time_statistics 表的 created_by 字段...\n');

  try {
    // 检查表结构
    const columns = await db.raw('DESCRIBE time_statistics');
    console.log('=== time_statistics 表字段 ===');
    columns[0].forEach(col => {
      console.log(`  - ${col.Field} (${col.Type}) ${col.Null === 'YES' ? 'NULL' : 'NOT NULL'} ${col.Key ? `[${col.Key}]` : ''}`);
    });

    // 检查数据
    console.log('\n=== time_statistics 数据统计 ===');
    const total = await db('time_statistics').count('* as count').first();
    console.log(`总记录数: ${total.count}`);

    const withCreatedBy = await db('time_statistics').whereNotNull('created_by').count('* as count').first();
    console.log(`有 created_by 的记录: ${withCreatedBy.count}`);

    const withoutCreatedBy = await db('time_statistics').whereNull('created_by').count('* as count').first();
    console.log(`没有 created_by 的记录: ${withoutCreatedBy.count}`);

    // 查看最近的记录
    console.log('\n=== 最近的 10 条记录 ===');
    const recent = await db('time_statistics')
      .leftJoin('hospitals', 'time_statistics.hospital_id', 'hospitals.id')
      .leftJoin('users', 'time_statistics.created_by', 'users.id')
      .select(
        'time_statistics.id',
        'hospitals.name as hospital_name',
        'time_statistics.year',
        'time_statistics.week_number',
        'time_statistics.time_spent_hours',
        'time_statistics.created_by',
        'users.name as created_by_name',
        'time_statistics.created_at'
      )
      .orderBy('time_statistics.created_at', 'desc')
      .limit(10);

    recent.forEach(r => {
      console.log(`  - ${r.hospital_name} | ${r.year}年第${r.week_number}周 | ${r.time_spent_hours}h | 创建人: ${r.created_by_name || '未知'} | ${r.created_at}`);
    });

    console.log('\n检查完成！');
  } catch (error) {
    console.error('检查失败:', error);
  } finally {
    await db.destroy();
  }
}

checkTimeStatistics();
