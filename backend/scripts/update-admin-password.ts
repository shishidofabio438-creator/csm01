import bcryptjs from 'bcryptjs';
import knex from 'knex';
import * as dotenv from 'dotenv';

// 加载环境变量
dotenv.config();

const db = knex({
  client: 'mysql2',
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'hospital_db',
  },
});

async function updateAdminPassword() {
  try {
    console.log('正在更新 admin 用户密码...');

    // 生成新密码的哈希
    const newPassword = 'admin123';
    const hashedPassword = await bcryptjs.hash(newPassword, 10);

    // 更新数据库
    const result = await db('users')
      .where({ username: 'admin' })
      .update({
        password_hash: hashedPassword,
        updated_at: new Date(),
      });

    if (result > 0) {
      console.log('✅ admin 用户密码已更新为: admin123');
    } else {
      console.log('❌ 未找到 admin 用户');
    }

    await db.destroy();
  } catch (error) {
    console.error('❌ 更新密码失败:', error);
    await db.destroy();
    process.exit(1);
  }
}

updateAdminPassword();
