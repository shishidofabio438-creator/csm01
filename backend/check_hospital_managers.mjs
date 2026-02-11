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

async function checkHospitalManagers() {
  console.log('检查医院管理人员信息...\n');

  try {
    // 查看有工时记录的医院及其管理人员
    console.log('=== 有工时记录的医院及其管理人员 ===');
    const hospitalsWithTime = await db('time_statistics')
      .distinct('time_statistics.hospital_id')
      .leftJoin('hospitals', 'time_statistics.hospital_id', 'hospitals.id')
      .leftJoin('users', 'hospitals.manager_id', 'users.id')
      .select(
        'hospitals.id',
        'hospitals.name as hospital_name',
        'hospitals.manager_id',
        'users.name as manager_name'
      );

    hospitalsWithTime.forEach(h => {
      console.log(`  - ${h.hospital_name} | 管理人员: ${h.manager_name || '未分配'} (ID: ${h.manager_id || 'NULL'})`);
    });

    // 查看工时记录与医院管理人员的对应关系
    console.log('\n=== 工时记录详情（含医院管理人员） ===');
    const timeWithManager = await db('time_statistics')
      .leftJoin('hospitals', 'time_statistics.hospital_id', 'hospitals.id')
      .leftJoin('users as manager', 'hospitals.manager_id', 'manager.id')
      .leftJoin('users as creator', 'time_statistics.created_by', 'creator.id')
      .select(
        'hospitals.name as hospital_name',
        'time_statistics.year',
        'time_statistics.week_number',
        'time_statistics.time_spent_hours',
        'manager.name as manager_name',
        'creator.name as creator_name',
        'time_statistics.created_at'
      )
      .orderBy('time_statistics.created_at', 'desc')
      .limit(10);

    timeWithManager.forEach(t => {
      console.log(`  - ${t.hospital_name} | ${t.year}年第${t.week_number}周 | ${t.time_spent_hours}h`);
      console.log(`    医院管理人员: ${t.manager_name || '未分配'} | 记录创建人: ${t.creator_name || '未知'}`);
    });

    console.log('\n检查完成！');
  } catch (error) {
    console.error('检查失败:', error);
  } finally {
    await db.destroy();
  }
}

checkHospitalManagers();
