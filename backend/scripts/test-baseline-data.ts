import db from '../src/database/connection';
import { v4 as uuidv4 } from 'uuid';

/**
 * 测试脚本：为医院添加基线数据
 * 用于测试医院基线数据功能
 */

async function createTestBaselineData() {
  try {
    console.log('开始创建测试基线数据...\n');

    // 获取第一个医院
    const hospital = await db('hospitals').first();
    if (!hospital) {
      console.error('❌ 没有找到医院数据');
      process.exit(1);
    }

    console.log(`✓ 找到医院: ${hospital.name} (${hospital.id})\n`);

    // 检查是否已有基线数据
    const existing = await db('hospital_baseline_data')
      .where('hospital_id', hospital.id)
      .first();

    if (existing) {
      console.log('⚠️  该医院已有基线数据，将更新...\n');
    }

    // 准备测试数据
    const baselineData = {
      // 门诊类
      avg_registration: 500,
      online_registration_baseline: 300,
      avg_online_outpatient: 400,
      outpatient_visit_baseline: 450,

      // 住院类
      doctor_count: 50,
      admission_baseline: 100,
      first_course_baseline: 80,
      discharge_baseline: 95,
      disease_certificate_baseline: 90,

      // 检验类
      avg_weekly_lab_tests: 1200,

      // 体检类
      physical_exam_total: 200,
    };

    console.log('📊 测试数据:');
    console.log(JSON.stringify(baselineData, null, 2));
    console.log('');

    if (existing) {
      // 更新
      await db('hospital_baseline_data')
        .where('hospital_id', hospital.id)
        .update({
          data: JSON.stringify(baselineData),
          updated_at: new Date(),
        });
      console.log('✓ 基线数据已更新');
    } else {
      // 创建
      await db('hospital_baseline_data').insert({
        id: uuidv4(),
        hospital_id: hospital.id,
        data: JSON.stringify(baselineData),
      });
      console.log('✓ 基线数据已创建');
    }

    // 验证
    const saved = await db('hospital_baseline_data')
      .where('hospital_id', hospital.id)
      .first();

    console.log('\n✅ 验证成功！');
    console.log(`医院: ${hospital.name}`);
    console.log(`数据ID: ${saved.id}`);
    console.log(`创建时间: ${saved.created_at}`);
    console.log(`更新时间: ${saved.updated_at}`);

    console.log('\n🎉 测试数据创建完成！');
    console.log('\n📝 下一步:');
    console.log('1. 访问前端: http://localhost:8080/data-maintenance');
    console.log('2. 点击"字段配置" → "医院基线数据"');
    console.log('3. 或访问: http://localhost:8080/projects');
    console.log(`4. 选择"${hospital.name}" → 模块明细 → 数据初始化`);

  } catch (error) {
    console.error('❌ 错误:', error);
    process.exit(1);
  } finally {
    await db.destroy();
  }
}

createTestBaselineData();
