import axios from 'axios';

const API_BASE_URL = 'http://localhost:3004/api/v1';

interface TestResult {
  name: string;
  passed: boolean;
  message?: string;
}

const results: TestResult[] = [];

async function testSecondaryPermissions() {
  let adminToken = '';
  let adminRoleId = '';
  let managerRoleId = '';
  let csmRoleId = '';

  try {
    console.log('='.repeat(60));
    console.log('二级权限系统完整测试');
    console.log('='.repeat(60));

    // ==================== 测试1: 管理员登录 ====================
    console.log('\n【测试1】管理员登录');
    try {
      const loginResponse = await axios.post(`${API_BASE_URL}/auth/login`, {
        username: 'admin',
        password: 'admin123',
      });
      adminToken = loginResponse.data.tokens.accessToken;
      console.log('✓ 管理员登录成功');
      results.push({ name: '管理员登录', passed: true });
    } catch (error: any) {
      console.error('✗ 管理员登录失败:', error.response?.data || error.message);
      results.push({ name: '管理员登录', passed: false, message: error.message });
      throw error;
    }

    // ==================== 测试2: 获取所有角色 ====================
    console.log('\n【测试2】获取所有角色');
    try {
      const rolesResponse = await axios.get(`${API_BASE_URL}/roles`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const roles = rolesResponse.data.roles;
      adminRoleId = roles.find((r: any) => r.name === 'admin')?.id;
      managerRoleId = roles.find((r: any) => r.name === 'manager')?.id;
      csmRoleId = roles.find((r: any) => r.name === 'csm')?.id;

      console.log(`✓ 获取到 ${roles.length} 个角色`);
      console.log(`  - Admin ID: ${adminRoleId}`);
      console.log(`  - Manager ID: ${managerRoleId}`);
      console.log(`  - CSM ID: ${csmRoleId}`);
      results.push({ name: '获取所有角色', passed: true });
    } catch (error: any) {
      console.error('✗ 获取角色失败:', error.response?.data || error.message);
      results.push({ name: '获取所有角色', passed: false, message: error.message });
      throw error;
    }

    // ==================== 测试3: 获取所有角色的二级权限 ====================
    console.log('\n【测试3】获取所有角色的二级权限');
    try {
      const allPermsResponse = await axios.get(`${API_BASE_URL}/roles/secondary-permissions`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const allPermissions = allPermsResponse.data.permissions;

      console.log('✓ 成功获取所有角色的二级权限');
      console.log(`  - Admin 权限页面数: ${Object.keys(allPermissions.admin || {}).length}`);
      console.log(`  - Manager 权限页面数: ${Object.keys(allPermissions.manager || {}).length}`);
      console.log(`  - CSM 权限页面数: ${Object.keys(allPermissions.csm || {}).length}`);
      results.push({ name: '获取所有角色的二级权限', passed: true });
    } catch (error: any) {
      console.error('✗ 获取所有二级权限失败:', error.response?.data || error.message);
      results.push({ name: '获取所有角色的二级权限', passed: false, message: error.message });
      throw error;
    }

    // ==================== 测试4: 获取Admin角色的二级权限 ====================
    console.log('\n【测试4】获取Admin角色的二级权限');
    try {
      const adminPermsResponse = await axios.get(
        `${API_BASE_URL}/roles/${adminRoleId}/secondary-permissions`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      const adminPermissions = adminPermsResponse.data.permissions;

      console.log('✓ 成功获取Admin角色的二级权限');
      console.log('  数据维护页面权限:', adminPermissions['data-maintenance']?.join(', ') || '无');
      console.log('  运营看板页面权限:', adminPermissions['operation-dashboard']?.join(', ') || '无');
      console.log('  项目详情页面权限:', adminPermissions['project-detail']?.join(', ') || '无');
      results.push({ name: '获取Admin角色的二级权限', passed: true });
    } catch (error: any) {
      console.error('✗ 获取Admin二级权限失败:', error.response?.data || error.message);
      results.push({ name: '获取Admin角色的二级权限', passed: false, message: error.message });
      throw error;
    }

    // ==================== 测试5: 获取Manager角色的二级权限 ====================
    console.log('\n【测试5】获取Manager角色的二级权限');
    try {
      const managerPermsResponse = await axios.get(
        `${API_BASE_URL}/roles/${managerRoleId}/secondary-permissions`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      const managerPermissions = managerPermsResponse.data.permissions;

      console.log('✓ 成功获取Manager角色的二级权限');
      console.log('  数据维护页面权限:', managerPermissions['data-maintenance']?.join(', ') || '无');
      console.log('  运营看板页面权限:', managerPermissions['operation-dashboard']?.join(', ') || '无');
      console.log('  项目详情页面权限:', managerPermissions['project-detail']?.join(', ') || '无');
      results.push({ name: '获取Manager角色的二级权限', passed: true });
    } catch (error: any) {
      console.error('✗ 获取Manager二级权限失败:', error.response?.data || error.message);
      results.push({ name: '获取Manager角色的二级权限', passed: false, message: error.message });
      throw error;
    }

    // ==================== 测试6: 获取CSM角色的二级权限 ====================
    console.log('\n【测试6】获取CSM角色的二级权限');
    try {
      const csmPermsResponse = await axios.get(
        `${API_BASE_URL}/roles/${csmRoleId}/secondary-permissions`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      const csmPermissions = csmPermsResponse.data.permissions;

      console.log('✓ 成功获取CSM角色的二级权限');
      console.log('  数据维护页面权限:', csmPermissions['data-maintenance']?.join(', ') || '无');
      console.log('  运营看板页面权限:', csmPermissions['operation-dashboard']?.join(', ') || '无');
      console.log('  项目详情页面权限:', csmPermissions['project-detail']?.join(', ') || '无');
      results.push({ name: '获取CSM角色的二级权限', passed: true });
    } catch (error: any) {
      console.error('✗ 获取CSM二级权限失败:', error.response?.data || error.message);
      results.push({ name: '获取CSM角色的二级权限', passed: false, message: error.message });
      throw error;
    }

    // ==================== 测试7: 更新Manager的数据维护页面权限 ====================
    console.log('\n【测试7】更新Manager的数据维护页面权限');
    try {
      // 先获取当前权限
      const beforeResponse = await axios.get(
        `${API_BASE_URL}/roles/${managerRoleId}/secondary-permissions`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      const beforePerms = beforeResponse.data.permissions['data-maintenance'] || [];
      console.log('  更新前权限:', beforePerms.join(', ') || '无');

      // 更新权限：添加 modules 和 users
      const updateResponse = await axios.put(
        `${API_BASE_URL}/roles/${managerRoleId}/secondary-permissions/data-maintenance`,
        { permissions: ['hospitals', 'modules', 'users'] },
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      console.log('  更新后权限:', updateResponse.data.permissions.join(', '));

      // 验证更新
      const afterResponse = await axios.get(
        `${API_BASE_URL}/roles/${managerRoleId}/secondary-permissions`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      const afterPerms = afterResponse.data.permissions['data-maintenance'] || [];

      if (afterPerms.includes('modules') && afterPerms.includes('users')) {
        console.log('✓ Manager数据维护权限更新成功');
        results.push({ name: '更新Manager的数据维护页面权限', passed: true });
      } else {
        throw new Error('权限更新验证失败');
      }
    } catch (error: any) {
      console.error('✗ 更新Manager权限失败:', error.response?.data || error.message);
      results.push({ name: '更新Manager的数据维护页面权限', passed: false, message: error.message });
    }

    // ==================== 测试8: 切换CSM的单个二级权限 ====================
    console.log('\n【测试8】切换CSM的单个二级权限');
    try {
      // 获取当前权限
      const beforeResponse = await axios.get(
        `${API_BASE_URL}/roles/${csmRoleId}/secondary-permissions`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      const beforePerms = beforeResponse.data.permissions['project-detail'] || [];
      const hasTimeentry = beforePerms.includes('timeentry');
      console.log(`  切换前 timeentry 权限: ${hasTimeentry ? '有' : '无'}`);

      // 切换 timeentry 权限
      const toggleResponse = await axios.post(
        `${API_BASE_URL}/roles/${csmRoleId}/secondary-permissions/toggle`,
        { pageKey: 'project-detail', secondaryKey: 'timeentry' },
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      console.log(`  切换操作: ${toggleResponse.data.message}`);

      // 验证切换
      const afterResponse = await axios.get(
        `${API_BASE_URL}/roles/${csmRoleId}/secondary-permissions`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      const afterPerms = afterResponse.data.permissions['project-detail'] || [];
      const hasTimeentryAfter = afterPerms.includes('timeentry');
      console.log(`  切换后 timeentry 权限: ${hasTimeentryAfter ? '有' : '无'}`);

      if (hasTimeentry !== hasTimeentryAfter) {
        console.log('✓ CSM权限切换成功');
        results.push({ name: '切换CSM的单个二级权限', passed: true });
      } else {
        throw new Error('权限切换验证失败');
      }

      // 恢复原状
      if (hasTimeentry !== hasTimeentryAfter) {
        await axios.post(
          `${API_BASE_URL}/roles/${csmRoleId}/secondary-permissions/toggle`,
          { pageKey: 'project-detail', secondaryKey: 'timeentry' },
          { headers: { Authorization: `Bearer ${adminToken}` } }
        );
        console.log('  已恢复原始权限');
      }
    } catch (error: any) {
      console.error('✗ 切换CSM权限失败:', error.response?.data || error.message);
      results.push({ name: '切换CSM的单个二级权限', passed: false, message: error.message });
    }

    // ==================== 测试9: 恢复Manager的原始权限 ====================
    console.log('\n【测试9】恢复Manager的原始权限');
    try {
      await axios.put(
        `${API_BASE_URL}/roles/${managerRoleId}/secondary-permissions/data-maintenance`,
        { permissions: ['hospitals'] },
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      console.log('✓ Manager权限已恢复为原始状态');
      results.push({ name: '恢复Manager的原始权限', passed: true });
    } catch (error: any) {
      console.error('✗ 恢复Manager权限失败:', error.response?.data || error.message);
      results.push({ name: '恢复Manager的原始权限', passed: false, message: error.message });
    }

    // ==================== 测试10: 验证权限数据一致性 ====================
    console.log('\n【测试10】验证权限数据一致性');
    try {
      const allPermsResponse = await axios.get(`${API_BASE_URL}/roles/secondary-permissions`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const allPermissions = allPermsResponse.data.permissions;

      const adminPermsResponse = await axios.get(
        `${API_BASE_URL}/roles/${adminRoleId}/secondary-permissions`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      const adminPermissions = adminPermsResponse.data.permissions;

      // 验证数据一致性
      const allAdminPerms = JSON.stringify(allPermissions.admin);
      const singleAdminPerms = JSON.stringify(adminPermissions);

      if (allAdminPerms === singleAdminPerms) {
        console.log('✓ 权限数据一致性验证通过');
        results.push({ name: '验证权限数据一致性', passed: true });
      } else {
        throw new Error('权限数据不一致');
      }
    } catch (error: any) {
      console.error('✗ 权限数据一致性验证失败:', error.response?.data || error.message);
      results.push({ name: '验证权限数据一致性', passed: false, message: error.message });
    }

    // ==================== 测试总结 ====================
    console.log('\n' + '='.repeat(60));
    console.log('测试总结');
    console.log('='.repeat(60));

    const passedCount = results.filter(r => r.passed).length;
    const totalCount = results.length;
    const passRate = ((passedCount / totalCount) * 100).toFixed(1);

    console.log(`\n总测试数: ${totalCount}`);
    console.log(`通过: ${passedCount}`);
    console.log(`失败: ${totalCount - passedCount}`);
    console.log(`通过率: ${passRate}%\n`);

    results.forEach((result, index) => {
      const status = result.passed ? '✓' : '✗';
      const color = result.passed ? '\x1b[32m' : '\x1b[31m';
      const reset = '\x1b[0m';
      console.log(`${color}${status}${reset} ${index + 1}. ${result.name}`);
      if (!result.passed && result.message) {
        console.log(`   错误: ${result.message}`);
      }
    });

    if (passedCount === totalCount) {
      console.log('\n\x1b[32m✅ 所有测试通过！\x1b[0m\n');
      process.exit(0);
    } else {
      console.log('\n\x1b[31m❌ 部分测试失败\x1b[0m\n');
      process.exit(1);
    }

  } catch (error: any) {
    console.error('\n\x1b[31m❌ 测试执行失败\x1b[0m');
    console.error('错误详情:', error.response?.data || error.message);
    process.exit(1);
  }
}

testSecondaryPermissions();
