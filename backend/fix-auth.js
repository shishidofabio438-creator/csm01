import db from './dist/database/connection.js';

async function fixAuth() {
  try {
    console.log('正在修改 root 用户认证方式...');
    
    // 修改认证插件
    await db.raw("ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'password'");
    console.log('✓ 已修改 root@localhost 的认证方式');
    
    // 刷新权限
    await db.raw('FLUSH PRIVILEGES');
    console.log('✓ 已刷新权限');
    
    // 验证
    const result = await db.raw("SELECT user, host, plugin FROM mysql.user WHERE user='root'");
    console.log('\n✓ 当前认证方式：');
    result[0].forEach(row => {
      console.log(`  用户: ${row.user}@${row.host}, 插件: ${row.plugin}`);
    });
    
    console.log('\n✓ 修复完成！现在可以用 Navicat 连接了');
    process.exit(0);
  } catch (error) {
    console.error('✗ 错误:', error.message);
    process.exit(1);
  }
}

fixAuth();
