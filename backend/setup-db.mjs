import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

async function setupDatabase() {
  let connection;
  try {
    // 连接到 MySQL（不指定数据库）
    const connectionConfig = {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '3306'),
      user: process.env.DB_USER || 'root',
      multipleStatements: true,
    };

    // 只有在密码不为空时才添加密码
    if (process.env.DB_PASSWORD) {
      connectionConfig.password = process.env.DB_PASSWORD;
    }

    connection = await mysql.createConnection(connectionConfig);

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

    // 选择数据库
    await connection.execute(`USE ${dbName}`);
    console.log(`✅ Using database '${dbName}'`);

    // 读取并执行 SQL 文件
    const sqlFilePath = path.join(process.cwd(), 'database-setup.sql');
    const sqlContent = fs.readFileSync(sqlFilePath, 'utf8');

    // 分割 SQL 语句
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    console.log(`\n📝 Executing ${statements.length} SQL statements...`);

    for (let i = 0; i < statements.length; i++) {
      try {
        await connection.execute(statements[i]);
        console.log(`  ✅ Statement ${i + 1}/${statements.length} executed`);
      } catch (error) {
        console.error(`  ❌ Error executing statement ${i + 1}: ${error.message}`);
        console.error(`     SQL: ${statements[i].substring(0, 100)}...`);
        throw error;
      }
    }

    console.log('\n✅ Database setup complete!');
    console.log('\n📊 Test users created:');
    console.log('  - Email: admin@example.com, Password: password123, Role: admin');
    console.log('  - Email: manager@example.com, Password: password123, Role: manager');
    console.log('  - Email: csm@example.com, Password: password123, Role: csm');

    // 关闭连接
    await connection.end();
  } catch (error) {
    console.error('\n❌ Setup failed:', error.message);
    process.exit(1);
  }
}

setupDatabase();
