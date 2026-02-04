import db from './dist/database/connection.js';

async function assignRole() {
  try {
    // testuser 的 ID
    const testUserId = '1742a427-fd96-11f0-8c85-0469f8ed6faa';
    // manager 角色的 ID
    const managerRoleId = 'b60dd87e-a0a0-44c8-911e-da60b782ea62';
    
    // 检查是否已经分配
    const existing = await db('user_roles')
      .where('user_id', testUserId)
      .where('role_id', managerRoleId)
      .first();
    
    if (!existing) {
      await db('user_roles').insert({
        user_id: testUserId,
        role_id: managerRoleId
      });
      console.log('Role assigned successfully');
    } else {
      console.log('Role already assigned');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

assignRole();
