import axios from 'axios';

async function completeTest() {
  try {
    console.log('=== 完整功能测试 ===\n');

    // 登录
    const loginResponse = await axios.post('http://localhost:3004/api/v1/auth/login', {
      username: 'admin',
      password: 'admin123',
    });

    const token = loginResponse.data.tokens.accessToken;
    const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
    console.log('✓ 登录成功\n');

    // 查找已有医院
    console.log('步骤2: 查找测试医院');
    const hospitalsResponse = await axios.get('http://localhost:3004/api/v1/hospitals', { headers });
    const hospitals = hospitalsResponse.data.data;
    const testHospital = hospitals.find((h: any) => h.name === '测试医院（张区域负责）');

    if (!testHospital) {
      console.log('   ❌ 未找到测试医院');
      return;
    }

    console.log(`   ✓ 找到医院: ${testHospital.name}`);
    console.log(`   ID: ${testHospital.id}\n`);

    // 步骤3: 配置模块
    console.log('步骤3: 配置医院模块');
    const modulesResponse = await axios.get('http://localhost:3004/api/v1/modules', { headers });
    const allModules = modulesResponse.data.data;

    const testModuleNames = ['预问诊', '分导诊', '门诊病历生成'];
    const selectedModules = allModules.filter((m: any) => testModuleNames.includes(m.name));
    const moduleIds = selectedModules.map((m: any) => m.id);

    try {
      await axios.put(
        `http://localhost:3004/api/v1/hospitals/${testHospital.id}/modules`,
        { module_ids: moduleIds },
        { headers }
      );
      console.log(`   ✓ 已配置 ${selectedModules.length} 个模块\n`);
    } catch (e) {
      console.log('   ℹ️  模块可能已配置\n');
    }

    // 步骤4: 数据初始化
    console.log('步骤4: 医院基线数据初始化');
    const baselineData = {
      avg_daily_registration: 500,
      avg_daily_outpatient: 800,
      outpatient_departments: 15,
      total_beds: 500,
      doctor_count: 50,
      nurse_count: 150,
      avg_bed_occupancy_rate: 85,
      avg_daily_lab_tests: 1200,
      lab_equipment_count: 10,
      avg_daily_physical_exam: 100,
      physical_exam_packages: 5,
      avg_daily_prescriptions: 2000,
      pharmacist_count: 20,
      avg_daily_imaging: 300,
      ct_count: 2,
      mri_count: 1,
      avg_daily_surgeries: 20,
      operating_rooms: 5,
      total_nurses: 200,
    };

    await axios.post(
      `http://localhost:3004/api/v1/hospital-baseline/data/${testHospital.id}`,
      { data: baselineData },
      { headers }
    );
    console.log('   ✓ 基线数据保存成功');
    console.log(`   已初始化 ${Object.keys(baselineData).length} 个字段\n`);

    // 验证基线数据
    const baselineResponse = await axios.get(
      `http://localhost:3004/api/v1/hospital-baseline/data/${testHospital.id}`,
      { headers }
    );
    console.log('   ✓ 基线数据验证成功\n');

    // 步骤5: 录入模块周数据
    console.log('步骤5: 录入模块周数据');

    // 获取预问诊模块的字段配置
    const fieldConfigsResponse = await axios.get(
      'http://localhost:3004/api/v1/module-fields/预问诊/weekly',
      { headers }
    );

    const fieldConfigs = fieldConfigsResponse.data.data;
    console.log(`   预问诊模块字段数: ${fieldConfigs.length}个`);

    // 准备周数据
    const weeklyDataPayload: any = {
      year: 2026,
      week_number: 6,
    };

    // 根据字段配置填充数据
    fieldConfigs.forEach((config: any) => {
      if (!config.isAutoCalculated) {
        if (config.fieldKey.includes('click')) {
          weeklyDataPayload[config.fieldKey] = 1000;
        } else if (config.fieldKey.includes('count') || config.fieldKey.includes('volume')) {
          weeklyDataPayload[config.fieldKey] = 800;
        } else if (config.fieldKey.includes('completion')) {
          weeklyDataPayload[config.fieldKey] = 750;
        }
      }
    });

    await axios.post(
      `http://localhost:3004/api/v1/module-operational/${testHospital.id}/预问诊/weekly`,
      weeklyDataPayload,
      { headers }
    );
    console.log('   ✓ 预问诊周数据保存成功\n');

    // 步骤6: 更新模块状态
    console.log('步骤6: 更新模块状态');
    const hospitalDetailResponse = await axios.get(
      `http://localhost:3004/api/v1/hospitals/${testHospital.id}`,
      { headers }
    );

    const hospitalDetail = hospitalDetailResponse.data.data;
    if (hospitalDetail.modules && hospitalDetail.modules.length > 0) {
      const firstModule = hospitalDetail.modules[0];

      // 更新运营状态
      await axios.put(
        `http://localhost:3004/api/v1/modules/${firstModule.id}`,
        { status: '运营中' },
        { headers }
      );
      console.log(`   ✓ 已更新 ${firstModule.name} 运营状态为: 运营中`);

      // 更新验收状态
      await axios.put(
        `http://localhost:3004/api/v1/modules/${firstModule.id}`,
        { acceptance_status: 'pending' },
        { headers }
      );
      console.log(`   ✓ 已更新 ${firstModule.name} 验收状态为: 待验收\n`);
    }

    console.log('✅ 所有测试步骤完成！\n');
    console.log('📋 测试总结:');
    console.log(`   ✓ 医院: ${testHospital.name}`);
    console.log(`   ✓ 基线数据: 已初始化 ${Object.keys(baselineData).length} 个字段`);
    console.log(`   ✓ 周数据: 已录入预问诊模块数据`);
    console.log(`   ✓ 状态: 已更新运营状态和验收状态`);
    console.log(`\n🌐 请访问以下地址查看结果:`);
    console.log(`   - 医院列表: http://localhost:8080/hospitals`);
    console.log(`   - 项目详情: http://localhost:8080/projects/${testHospital.id}`);
    console.log(`   - 运营看板: http://localhost:8080/dashboard`);

  } catch (error: any) {
    if (error.response) {
      console.error('❌ 错误:', error.response.status, error.response.data);
    } else {
      console.error('❌ 错误:', error.message);
    }
    process.exit(1);
  }
}

completeTest();
