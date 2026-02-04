import mysql from 'mysql2/promise';

async function setupDatabase() {
  let connection;
  try {
    // 连接到 MySQL（不指定数据库）
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '3306'),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || 'password',
    });

    console.log('✅ Connected to MySQL');

    // 创建数据库
    const dbName = process.env.DB_NAME || 'hospital_db';
    try {
      await connection.execute(`CREATE DATABASE IF NOT EXISTS ${dbName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
      console.log(`✅ Database '${dbName}' created or already exists`);
    } catch (error) {
      console.error(`❌ Error creating database: ${error.message}`);
      throw error;
    }

    // 关闭连接
    await connection.end();
    console.log('✅ Setup complete');
  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    process.exit(1);
  }
}

setupDatabase();
