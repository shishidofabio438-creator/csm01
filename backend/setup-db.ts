import db from './src/database/connection.js';
import { v4 as uuidv4 } from 'uuid';
import bcryptjs from 'bcryptjs';

async function setupDatabase() {
  try {
    console.log('Starting database setup...');

    // 检查username列是否存在
    const columns = await db.raw('DESCRIBE users');
    const hasUsername = columns[0].some((col: any) => col.Field === 'username');
    const hasRole = columns[0].some((col: any) => col.Field === 'role');

    if (!hasUsername) {
      console.log('Adding username column...');
      await db.schema.table('users', (table) => {
        table.string('username', 100).nullable().after('id');
      });
      console.log('✓ Username column added');

      // 为现有用户生成username
      console.log('Generating usernames for existing users...');
      const users = await db('users').select('*');
      for (let i = 0; i < users.length; i++) {
        const user = users[i];
        const username = `user_${i + 1}`;
        await db('users').where('id', user.id).update({ username });
      }
      console.log('✓ Usernames generated');

      // 现在添加唯一约束
      console.log('Adding unique constraint to username...');
      await db.schema.table('users', (table) => {
        table.unique(['username']);
      });
      console.log('✓ Unique constraint added');
    } else {
      console.log('✓ Username column already exists');
    }

    // 删除role列如果存在
    if (hasRole) {
      console.log('Removing role column...');
      await db.schema.table('users', (table) => {
        table.dropColumn('role');
      });
      console.log('✓ Role column removed');
    }

    // 检查roles表是否存在
    const hasRolesTable = await db.schema.hasTable('roles');
    if (!hasRolesTable) {
      console.log('Creating roles table...');
      await db.schema.createTable('roles', (table) => {
        table.uuid('id').primary();
        table.string('name', 100).unique().notNullable();
        table.text('description');
        table.timestamps(true, true);
      });
      console.log('✓ Roles table created');
    } else {
      console.log('✓ Roles table already exists');
    }

    // 检查user_roles表是否存在
    const hasUserRolesTable = await db.schema.hasTable('user_roles');
    if (!hasUserRolesTable) {
      console.log('Creating user_roles table...');
      await db.schema.createTable('user_roles', (table) => {
        table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
        table.uuid('role_id').notNullable().references('id').inTable('roles').onDelete('CASCADE');
        table.primary(['user_id', 'role_id']);
        table.timestamps(true, true);
      });
      console.log('✓ User_roles table created');
    } else {
      console.log('✓ User_roles table already exists');
    }

    // 创建默认角色
    console.log('Creating default roles...');
    const roles = [
      { name: 'admin', description: '管理员' },
      { name: 'manager', description: '区域负责人' },
      { name: 'csm', description: '客户成功经理' },
      { name: 'faq_reviewer', description: 'FAQ审核员' },
    ];

    for (const role of roles) {
      const existing = await db('roles').where('name', role.name).first();
      if (!existing) {
        await db('roles').insert({
          id: uuidv4(),
          name: role.name,
          description: role.description,
        });
        console.log(`✓ Role created: ${role.name}`);
      } else {
        console.log(`✓ Role already exists: ${role.name}`);
      }
    }

    // 迁移现有用户数据
    console.log('Migrating user data...');
    const users = await db('users').select('*');
    for (const user of users) {
      // 添加username如果不存在
      if (!user.username) {
        const username = `user_${user.id.substring(0, 8)}`;
        await db('users').where('id', user.id).update({ username });
        console.log(`✓ Username added for user: ${user.id}`);
      }

      // 迁移role到user_roles
      if (user.role) {
        const role = await db('roles').where('name', user.role).first();
        if (role) {
          const existing = await db('user_roles')
            .where('user_id', user.id)
            .where('role_id', role.id)
            .first();
          if (!existing) {
            await db('user_roles').insert({
              user_id: user.id,
              role_id: role.id,
            });
            console.log(`✓ Role assigned to user: ${user.id} -> ${user.role}`);
          }
        }
      }
    }

    // 创建测试用户
    console.log('Creating test users...');
    const testUsers = [
      { name: 'Admin User', username: 'admin', email: 'admin@example.com', role: 'admin', region: 'Beijing' },
      { name: 'Manager User', username: 'manager', email: 'manager@example.com', role: 'manager', region: 'Shanghai' },
      { name: 'CSM User', username: 'csm', email: 'csm@example.com', role: 'csm', region: 'Guangzhou' },
    ];

    const hashedPassword = await bcryptjs.hash('password123', 10);

    for (const testUser of testUsers) {
      const existing = await db('users').where('username', testUser.username).orWhere('email', testUser.email).first();
      if (!existing) {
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

        console.log(`✓ Test user created: ${testUser.username}`);
      } else {
        console.log(`✓ Test user already exists: ${testUser.username}`);
        // 确保用户有正确的角色
        const role = await db('roles').where('name', testUser.role).first();
        if (role) {
          const hasRole = await db('user_roles')
            .where('user_id', existing.id)
            .where('role_id', role.id)
            .first();
          if (!hasRole) {
            await db('user_roles').insert({
              user_id: existing.id,
              role_id: role.id,
            });
            console.log(`✓ Role assigned to existing user: ${testUser.username}`);
          }
        }
      }
    }

    console.log('\n✅ Database setup completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database setup failed:', error);
    process.exit(1);
  }
}

setupDatabase();
