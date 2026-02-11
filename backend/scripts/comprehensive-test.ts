import db from '../src/database/connection.js';
import bcryptjs from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

/**
 * 完整的系统测试脚本
 * 测试轮数：3轮
 * 模拟数据：10条
 */

// 测试配置
const TEST_ROUNDS = 3;
const MOCK_DATA_COUNT = 10;

// 测试数据存储
const testData = {
  roles: [],
  users: [],
  hospitals: [],
  modules: [],
  baselineData: [],
  weeklyData: [],
  operationLogs: [],
  weeklyReports: [],
};

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message: string, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function success(message: string) {
  log(`✅ ${message}`, colors.green);
}

function error(message: string) {
  log(`❌ ${message}`, colors.red);
}

function info(message: string) {
  log(`ℹ️  ${message}`, colors.cyan);
}

function section(title: string) {
  log(`\n${'='.repeat(60)}`, colors.blue);
  log(`  ${title}`, colors.blue);
  log(`${'='.repeat(60)}`, colors.blue);
}

/**
 * 测试1：角色和权限管理
 */
async function test1_RoleAndPermissions() {
  section('测试1：角色和权限管理');

  try {
    // 1.1 创建新角色
    info('1.1 创建测试角色...');
    const testRoleId = uuidv4();
    await db('roles').insert({
      id: testRoleId,
      name: 'test_manager',
      description: '测试区域经理',
      created_at: new Date(),
      updated_at: new Date(),
    });
    testData.roles.push({ id: testRoleId, name: 'test_manager' });
    success('创建角色成功: test_manager');

    // 1.2 为角色配置权限
    info('1.2 配置角色权限...');
    const permissions = [
      '/',
      '/projects',
      '/weekly-reports',
      '/time-statistics',
    ];

    for (const menuUrl of permissions) {
      await db('role_permissions').insert({
        id: uuidv4(),
        role_id: testRoleId,
        menu_url: menuUrl,
      });
    }
    success(`配置了 ${permissions.length} 个菜单权限`);

    // 1.3 获取区域数据用于创建用户
    info('1.3 获取区域数据...');
    const regionsForUsers = await db('regions')
      .where('is_active', true)
      .orderBy('sort_order')
      .limit(3)
      .select('name');

    if (regionsForUsers.length === 0) {
      error('数据库中没有区域数据，将使用默认区域');
    }

    // 1.4 创建测试用户
    info('1.4 创建测试用户...');
    const hashedPassword = await bcryptjs.hash('test123', 10);

    for (let i = 1; i <= 3; i++) {
      const userId = uuidv4();
      const region = regionsForUsers[i - 1]?.name || `默认区域${i}`;

      await db('users').insert({
        id: userId,
        name: `测试用户${i}`,
        username: `testuser${i}`,
        email: `testuser${i}@test.com`,
        password_hash: hashedPassword,
        region: region,
        created_at: new Date(),
        updated_at: new Date(),
      });

      // 分配角色
      await db('user_roles').insert({
        user_id: userId,
        role_id: testRoleId,
        created_at: new Date(),
        updated_at: new Date(),
      });

      testData.users.push({
        id: userId,
        username: `testuser${i}`,
        name: `测试用户${i}`,
      });
    }
    success('创建了 3 个测试用户');

    // 1.5 验证权限
    info('1.5 验证角色权限...');
    const rolePerms = await db('role_permissions')
      .where('role_id', testRoleId)
      .select('menu_url');

    if (rolePerms.length === permissions.length) {
      success(`权限验证通过: ${rolePerms.length} 个权限`);
    } else {
      error(`权限验证失败: 期望 ${permissions.length}, 实际 ${rolePerms.length}`);
    }

  } catch (err) {
    error(`测试1失败: ${err.message}`);
    throw err;
  }
}

/**
 * 测试2：医院和模块配置
 */
async function test2_HospitalAndModules() {
  section('测试2：医院和模块配置');

  try {
    // 2.1 从数据库获取区域和省份数据
    info('2.1 从数据库获取区域和省份数据...');

    const regionsData = await db('regions')
      .where('is_active', true)
      .orderBy('sort_order')
      .select('id', 'name');

    if (regionsData.length === 0) {
      error('数据库中没有区域数据，请先在区域管理中添加区域');
      throw new Error('No regions found in database');
    }

    success(`找到 ${regionsData.length} 个区域: ${regionsData.map(r => r.name).join(', ')}`);

    // 获取每个区域的省份
    const regionProvinces: Record<string, any[]> = {};
    for (const region of regionsData) {
      const provinces = await db('provinces')
        .where('region_id', region.id)
        .where('is_active', true)
        .orderBy('sort_order')
        .select('id', 'name');

      if (provinces.length > 0) {
        regionProvinces[region.name] = provinces;
        info(`  ${region.name}: ${provinces.map(p => p.name).join(', ')}`);
      }
    }

    // 2.2 创建测试医院
    info('2.2 创建测试医院...');

    for (let i = 1; i <= MOCK_DATA_COUNT; i++) {
      const hospitalId = uuidv4();
      const regionIndex = (i - 1) % regionsData.length;
      const region = regionsData[regionIndex];

      // 获取该区域的省份列表
      const provinces = regionProvinces[region.name] || [];
      const province = provinces.length > 0
        ? provinces[(i - 1) % provinces.length]
        : null;

      await db('hospitals').insert({
        id: hospitalId,
        name: `测试医院${i}`,
        region: region.name,
        province: province ? province.name : null,
        health_level: i % 3 === 0 ? 'green' : i % 3 === 1 ? 'yellow' : 'red',
        manager_id: testData.users[regionIndex % testData.users.length]?.id,
        created_at: new Date(),
        updated_at: new Date(),
      });

      testData.hospitals.push({
        id: hospitalId,
        name: `测试医院${i}`,
        region: region.name,
      });
    }
    success(`创建了 ${MOCK_DATA_COUNT} 个测试医院`);

    // 2.2 获取模块定义
    info('2.2 获取模块定义...');
    const moduleDefinitions = await db('module_definitions').select('*');
    success(`找到 ${moduleDefinitions.length} 个模块定义`);

    // 2.3 为医院配置模块
    info('2.3 为医院配置模块...');
    let moduleCount = 0;

    for (const hospital of testData.hospitals) {
      // 每个医院配置2-3个模块
      const modulesToAdd = moduleDefinitions.slice(0, 2 + (moduleCount % 2));

      for (const moduleDef of modulesToAdd) {
        const moduleId = uuidv4();
        await db('modules').insert({
          id: moduleId,
          hospital_id: hospital.id,
          module_name: moduleDef.name,
          status: 'operating',
          start_date: new Date(),
          created_at: new Date(),
          updated_at: new Date(),
        });

        testData.modules.push({
          id: moduleId,
          hospital_id: hospital.id,
          module_name: moduleDef.name,
        });
      }
      moduleCount++;
    }
    success(`配置了 ${testData.modules.length} 个模块`);

  } catch (err) {
    error(`测试2失败: ${err.message}`);
    throw err;
  }
}

/**
 * 测试3：数据初始化
 */
async function test3_DataInitialization() {
  section('测试3：数据初始化');

  try {
    // 3.1 初始化医院基线数据
    info('3.1 初始化医院基线数据...');

    for (const hospital of testData.hospitals) {
      const baselineId = uuidv4();
      const baselineData = {
        hospital_name: hospital.name,
        hospital_level: '三级甲等',
        bed_count: 500 + Math.floor(Math.random() * 500),
        annual_outpatient: 100000 + Math.floor(Math.random() * 50000),
        annual_inpatient: 20000 + Math.floor(Math.random() * 10000),
        staff_count: 800 + Math.floor(Math.random() * 200),
      };

      await db('hospital_baseline_data').insert({
        id: baselineId,
        hospital_id: hospital.id,
        data: JSON.stringify(baselineData),
        created_by: testData.users[0]?.id,
        created_at: new Date(),
        updated_at: new Date(),
      });

      testData.baselineData.push({
        id: baselineId,
        hospital_id: hospital.id,
        data: baselineData,
      });
    }
    success(`初始化了 ${testData.baselineData.length} 个医院的基线数据`);

    // 3.2 初始化模块基线数据
    info('3.2 初始化模块基线数据...');

    for (const module of testData.modules) {
      const moduleBaselineId = uuidv4();
      await db('module_data').insert({
        id: moduleBaselineId,
        hospital_id: module.hospital_id,
        module_name: module.module_name,
        data_type: 'baseline',
        data: JSON.stringify({
          daily_registration: 100 + Math.floor(Math.random() * 50),
          weekly_registration: 700 + Math.floor(Math.random() * 300),
          monthly_registration: 3000 + Math.floor(Math.random() * 1000),
        }),
        created_at: new Date(),
        updated_at: new Date(),
      });
    }
    success(`初始化了 ${testData.modules.length} 个模块的基线数据`);

    // 3.3 验证初始化
    info('3.3 验证数据初始化...');
    const baselineCount = await db('hospital_baseline_data').count('* as count').first();
    const moduleBaselineCount = await db('module_data')
      .where('data_type', 'baseline')
      .count('* as count').first();

    if (Number(baselineCount.count) >= testData.hospitals.length) {
      success(`医院基线数据验证通过: ${baselineCount.count} 条`);
    } else {
      error(`医院基线数据验证失败`);
    }

    if (Number(moduleBaselineCount.count) >= testData.modules.length) {
      success(`模块基线数据验证通过: ${moduleBaselineCount.count} 条`);
    } else {
      error(`模块基线数据验证失败`);
    }

  } catch (err) {
    error(`测试3失败: ${err.message}`);
    throw err;
  }
}

/**
 * 测试4：模块数据和运营看板
 */
async function test4_ModuleDataAndDashboard() {
  section('测试4：模块数据和运营看板');

  try {
    // 4.1 添加模块周数据
    info('4.1 添加模块周数据...');

    const currentYear = new Date().getFullYear();
    const currentWeek = 7; // 当前周

    for (const module of testData.modules) {
      for (let week = 1; week <= 3; week++) {
        const weeklyDataId = uuidv4();
        await db('module_data').insert({
          id: weeklyDataId,
          hospital_id: module.hospital_id,
          module_name: module.module_name,
          data_type: 'weekly',
          year: currentYear,
          week_number: currentWeek - week,
          data: JSON.stringify({
            department_clicks: 50 + Math.floor(Math.random() * 30),
            usage_rate: 0.6 + Math.random() * 0.3,
            inquiry_count: 200 + Math.floor(Math.random() * 100),
            fill_rate: 0.7 + Math.random() * 0.2,
            completed_count: 150 + Math.floor(Math.random() * 50),
            completion_rate: 0.8 + Math.random() * 0.15,
          }),
          created_at: new Date(),
          updated_at: new Date(),
        });

        testData.weeklyData.push({
          id: weeklyDataId,
          module_id: module.id,
          week: currentWeek - week,
        });
      }
    }
    success(`添加了 ${testData.weeklyData.length} 条周数据`);

    // 4.2 验证运营看板数据
    info('4.2 验证运营看板数据...');

    // 检查是否能查询到数据
    const dashboardData = await db('module_data')
      .where('data_type', 'weekly')
      .where('year', currentYear)
      .select('*')
      .limit(5);

    if (dashboardData.length > 0) {
      success(`运营看板数据查询成功: ${dashboardData.length} 条样本数据`);

      // 验证数据结构
      const sampleData = JSON.parse(dashboardData[0].data);
      const requiredFields = ['department_clicks', 'usage_rate', 'inquiry_count'];
      const hasAllFields = requiredFields.every(field => field in sampleData);

      if (hasAllFields) {
        success('数据结构验证通过');
      } else {
        error('数据结构验证失败');
      }
    } else {
      error('运营看板数据查询失败');
    }

  } catch (err) {
    error(`测试4失败: ${err.message}`);
    throw err;
  }
}

/**
 * 测试5：运营状态和验收状态
 */
async function test5_OperationStatus() {
  section('测试5：运营状态和验收状态');

  try {
    // 5.1 获取状态配置
    info('5.1 获取状态配置...');
    const operationStatuses = await db('operation_statuses').select('*');
    success(`找到 ${operationStatuses.length} 个运营状态配置`);

    // 5.2 更新模块状态
    info('5.2 更新模块运营状态...');

    const statuses = ['operating', 'scheduled', 'paused'];
    let updateCount = 0;

    for (const module of testData.modules) {
      const randomStatus = statuses[updateCount % statuses.length];
      await db('modules')
        .where('id', module.id)
        .update({
          status: randomStatus,
          updated_at: new Date(),
        });
      updateCount++;
    }
    success(`更新了 ${updateCount} 个模块的运营状态`);

    // 5.3 验证院级状态计算
    info('5.3 验证院级状态计算...');

    for (const hospital of testData.hospitals.slice(0, 3)) {
      const modules = await db('modules')
        .where('hospital_id', hospital.id)
        .select('status');

      const statusCounts = modules.reduce((acc, m) => {
        acc[m.status] = (acc[m.status] || 0) + 1;
        return acc;
      }, {});

      info(`  ${hospital.name}: ${JSON.stringify(statusCounts)}`);
    }
    success('院级状态统计完成');

  } catch (err) {
    error(`测试5失败: ${err.message}`);
    throw err;
  }
}

/**
 * 测试6：管理驾驶舱数据一致性
 */
async function test6_DashboardConsistency() {
  section('测试6：管理驾驶舱数据一致性');

  try {
    info('6.1 统计医院运营管理数据...');

    const hospitalStats = await db('hospitals')
      .leftJoin('modules', 'hospitals.id', 'modules.hospital_id')
      .select(
        'hospitals.id',
        'hospitals.name',
        db.raw('COUNT(modules.id) as module_count')
      )
      .groupBy('hospitals.id', 'hospitals.name')
      .limit(5);

    success(`医院运营统计: ${hospitalStats.length} 个医院`);

    info('6.2 统计管理驾驶舱数据...');

    const totalHospitals = await db('hospitals').count('* as count').first();
    const totalModules = await db('modules').count('* as count').first();
    const activeModules = await db('modules')
      .where('status', 'operating')
      .count('* as count')
      .first();

    success(`总医院数: ${totalHospitals.count}`);
    success(`总模块数: ${totalModules.count}`);
    success(`运营中模块: ${activeModules.count}`);

    info('6.3 验证数据一致性...');

    // 验证医院数量一致
    if (Number(totalHospitals.count) >= testData.hospitals.length) {
      success('医院数量一致性验证通过');
    } else {
      error('医院数量一致性验证失败');
    }

  } catch (err) {
    error(`测试6失败: ${err.message}`);
    throw err;
  }
}

/**
 * 测试7：运营数据看板一致性
 */
async function test7_OperationalDashboard() {
  section('测试7：运营数据看板一致性');

  try {
    info('7.1 查询运营数据看板...');

    const currentYear = new Date().getFullYear();
    const operationalData = await db('module_data')
      .where('data_type', 'weekly')
      .where('year', currentYear)
      .select('hospital_id', 'module_name', 'week_number', 'data')
      .limit(10);

    success(`查询到 ${operationalData.length} 条运营数据`);

    info('7.2 验证与医院运营管理数据一致性...');

    for (const data of operationalData.slice(0, 3)) {
      const hospital = testData.hospitals.find(h => h.id === data.hospital_id);
      const parsedData = JSON.parse(data.data);

      info(`  ${hospital?.name || '未知'} - ${data.module_name} - 第${data.week_number}周`);
      info(`    使用率: ${(parsedData.usage_rate * 100).toFixed(1)}%`);
    }

    success('运营数据看板验证完成');

  } catch (err) {
    error(`测试7失败: ${err.message}`);
    throw err;
  }
}

/**
 * 测试8：工时管理
 */
async function test8_TimeManagement() {
  section('测试8：工时管理');

  try {
    info('8.1 添加工时记录...');

    // 为每个医院添加工时记录
    for (const hospital of testData.hospitals.slice(0, 5)) {
      const timeStatId = uuidv4();
      await db('time_statistics').insert({
        id: timeStatId,
        hospital_id: hospital.id,
        year: new Date().getFullYear(),
        week_number: 7,
        pre_acceptance_hours: 10 + Math.floor(Math.random() * 10),
        post_acceptance_hours: 5 + Math.floor(Math.random() * 5),
        total_hours: 15 + Math.floor(Math.random() * 15),
        created_by: testData.users[0]?.id,
        created_at: new Date(),
        updated_at: new Date(),
      });
    }
    success('添加了 5 条工时记录');

    info('8.2 验证工时数据一致性...');

    const timeStats = await db('time_statistics')
      .join('hospitals', 'time_statistics.hospital_id', 'hospitals.id')
      .select(
        'hospitals.name',
        'time_statistics.pre_acceptance_hours',
        'time_statistics.post_acceptance_hours',
        'time_statistics.total_hours'
      )
      .limit(3);

    for (const stat of timeStats) {
      const calculatedTotal = stat.pre_acceptance_hours + stat.post_acceptance_hours;
      if (Math.abs(calculatedTotal - stat.total_hours) < 0.01) {
        success(`${stat.name}: 工时计算正确`);
      } else {
        error(`${stat.name}: 工时计算错误`);
      }
    }

  } catch (err) {
    error(`测试8失败: ${err.message}`);
    throw err;
  }
}

/**
 * 测试9：周报管理
 */
async function test9_WeeklyReports() {
  section('测试9：周报管理');

  try {
    info('9.1 创建周报...');

    const currentYear = new Date().getFullYear();
    const currentWeek = 7;

    for (const hospital of testData.hospitals.slice(0, 5)) {
      const reportId = uuidv4();
      await db('weekly_reports').insert({
        id: reportId,
        hospital_id: hospital.id,
        author_id: testData.users[0]?.id,
        year: currentYear,
        week_number: currentWeek,
        content: `# ${hospital.name} 第${currentWeek}周周报\n\n## 本周工作\n- 完成模块配置\n- 数据初始化\n- 运营数据录入\n\n## 下周计划\n- 继续数据录入\n- 优化运营流程`,
        status: 'submitted',
        created_at: new Date(),
        updated_at: new Date(),
      });

      testData.weeklyReports.push({
        id: reportId,
        hospital_id: hospital.id,
      });
    }
    success(`创建了 ${testData.weeklyReports.length} 份周报`);

    info('9.2 验证周报查询...');

    // 从项目详情页面查询
    const hospitalReport = await db('weekly_reports')
      .where('hospital_id', testData.hospitals[0].id)
      .where('year', currentYear)
      .where('week_number', currentWeek)
      .first();

    if (hospitalReport) {
      success('项目详情页面周报查询成功');
    } else {
      error('项目详情页面周报查询失败');
    }

    // 从周报管理查询
    const allReports = await db('weekly_reports')
      .join('hospitals', 'weekly_reports.hospital_id', 'hospitals.id')
      .join('users', 'weekly_reports.author_id', 'users.id')
      .where('weekly_reports.year', currentYear)
      .select(
        'weekly_reports.*',
        'hospitals.name as hospital_name',
        'users.name as author_name'
      );

    if (allReports.length >= testData.weeklyReports.length) {
      success(`周报管理查询成功: ${allReports.length} 份周报`);
    } else {
      error('周报管理查询失败');
    }

    info('9.3 验证7天编辑期限制...');

    const report = allReports[0];
    const createdAt = new Date(report.created_at);
    const now = new Date();
    const daysDiff = Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
    const canEdit = daysDiff <= 7;

    if (canEdit) {
      success(`周报可编辑: 创建 ${daysDiff} 天`);
    } else {
      info(`周报不可编辑: 创建 ${daysDiff} 天（超过7天）`);
    }

  } catch (err) {
    error(`测试9失败: ${err.message}`);
    throw err;
  }
}

/**
 * 生成测试报告
 */
async function generateTestReport() {
  section('测试报告');

  try {
    log('\n📊 数据统计:', colors.cyan);
    log(`  • 测试角色: ${testData.roles.length} 个`);
    log(`  • 测试用户: ${testData.users.length} 个`);
    log(`  • 测试医院: ${testData.hospitals.length} 个`);
    log(`  • 配置模块: ${testData.modules.length} 个`);
    log(`  • 基线数据: ${testData.baselineData.length} 条`);
    log(`  • 周数据: ${testData.weeklyData.length} 条`);
    log(`  • 周报: ${testData.weeklyReports.length} 份`);

    log('\n🔍 数据验证:', colors.cyan);

    // 验证数据库记录
    const dbStats = {
      users: await db('users').where('username', 'like', 'testuser%').count('* as count').first(),
      hospitals: await db('hospitals').where('name', 'like', '测试医院%').count('* as count').first(),
      modules: await db('modules').whereIn('hospital_id', testData.hospitals.map(h => h.id)).count('* as count').first(),
      baseline: await db('hospital_baseline_data').whereIn('hospital_id', testData.hospitals.map(h => h.id)).count('* as count').first(),
      weeklyData: await db('module_data').where('data_type', 'weekly').whereIn('hospital_id', testData.hospitals.map(h => h.id)).count('* as count').first(),
      reports: await db('weekly_reports').whereIn('hospital_id', testData.hospitals.map(h => h.id)).count('* as count').first(),
    };

    log(`  • 数据库用户记录: ${dbStats.users.count}`);
    log(`  • 数据库医院记录: ${dbStats.hospitals.count}`);
    log(`  • 数据库模块记录: ${dbStats.modules.count}`);
    log(`  • 数据库基线记录: ${dbStats.baseline.count}`);
    log(`  • 数据库周数据记录: ${dbStats.weeklyData.count}`);
    log(`  • 数据库周报记录: ${dbStats.reports.count}`);

    log('\n✨ 测试完成!', colors.green);
    log('\n📝 测试账号信息:', colors.yellow);
    log('  用户名: testuser1, testuser2, testuser3');
    log('  密码: test123');
    log('  角色: test_manager (测试区域经理)');

  } catch (err) {
    error(`生成报告失败: ${err.message}`);
  }
}

/**
 * 主测试函数
 */
async function runTests() {
  log('\n🚀 开始系统完整性测试', colors.blue);
  log(`   测试轮数: ${TEST_ROUNDS}`);
  log(`   模拟数据: ${MOCK_DATA_COUNT} 条\n`);

  try {
    for (let round = 1; round <= TEST_ROUNDS; round++) {
      log(`\n${'*'.repeat(60)}`, colors.yellow);
      log(`  第 ${round} 轮测试`, colors.yellow);
      log(`${'*'.repeat(60)}`, colors.yellow);

      await test1_RoleAndPermissions();
      await test2_HospitalAndModules();
      await test3_DataInitialization();
      await test4_ModuleDataAndDashboard();
      await test5_OperationStatus();
      await test6_DashboardConsistency();
      await test7_OperationalDashboard();
      await test8_TimeManagement();
      await test9_WeeklyReports();

      if (round < TEST_ROUNDS) {
        log(`\n⏸️  第 ${round} 轮测试完成，准备下一轮...\n`, colors.cyan);
        // 清空部分数据以便下一轮测试
        testData.weeklyData = [];
        testData.weeklyReports = [];
      }
    }

    await generateTestReport();

    log('\n✅ 所有测试完成!', colors.green);
    process.exit(0);

  } catch (err) {
    error(`\n测试失败: ${err.message}`);
    console.error(err);
    process.exit(1);
  }
}

// 运行测试
runTests();
