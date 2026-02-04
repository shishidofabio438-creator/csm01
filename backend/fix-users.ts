import db from './src/database/connection.js';
import bcryptjs from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

async function fixUsers() {
  try {
    console.log('Fixing users...');

    // 删除现有用户
    await db('user_roles').del();
    await db('users').del();

    // 创建测试用户
    const hashedPassword = await bcryptjs.hash('password123', 10);

    const testUsers = [
      { name: 'Admin User', username: 'admin', email: 'admin@example.com', role: 'admin', region: 'Beijing' },
      { name: 'Manager User', username: 'manager', email: 'manager@example.com', role: 'manager', region: 'Shanghai' },
      { name: 'CSM User', username: 'csm', email: 'csm@example.com', role: 'csm', region: 'Guangzhou' },
    ];

    for (const testUser of testUsers) {
      const userId = uuidv4();
      await db('users').insert({
        id: userId,
        name: testUser.name,
        username: testUser.username,
        email: testUser.email,
        password_hash: hashedPassword,
        region: testUser.region,
      });

      const role = await db('roles').where('name', testUser.role).first();
      if (role) {
        await db('user_roles').insert({
          user_id: userId,
          role_id: role.id,
        });
      }

      console.log(`✓ User created: ${testUser.username}`);
    }

    // 为admin用户分配多个角色
    const adminUser = await db('users').where('username', 'admin').first();
    const faqRole = await db('roles').where('name', 'faq_reviewer').first();
    if (adminUser && faqRole) {
      await db('user_roles').insert({
        user_id: adminUser.id,
        role_id: faqRole.id,
      });
      console.log('✓ FAQ reviewer role assigned to admin');
    }

    console.log('\n✅ Users fixed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

fixUsers();
