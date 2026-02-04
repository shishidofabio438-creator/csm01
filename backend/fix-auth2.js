import db from './dist/database/connection.js';

async function fixAuth() {
  try {
    console.log('正在检查 MySQL 版本和插件...');
    
    // 检查 MySQL 版本
    const version = await db.raw('SELECT VERSION()');
    console.log(`✓ MySQL 版本: ${version[0][0]['VERSION()']}`);
    
    // 检查可用的认证插件
    const plugins = await db.raw("SELECT PLUGIN_NAME, PLUGIN_STATUS FROM INFORMATION_SCHEMA.PLUGINS WHERE PLUGIN_NAME LIKE '%password%'");
    console.log('\n✓ 可用的认证插件:');
    plugins[0].forEach(p => {
      console.log(`  - ${p.PLUGIN_NAME}: ${p.PLUGIN_STATUS}`);
    });
    
    // 尝试使用 caching_sha2_password
    console.log('\n正在修改认证方式...');
    await db.raw("ALTER USER 'root'@'localhost' IDENTIFIED BY 'password'");
    console.log('✓ 已修改 root 用户密码');
    
    await db.raw('FLUSH PRIVILEGES');
    console.log('✓ 已刷新权限');
    
    console.log('\n✓ 修复完成！');
    console.log('\n如果 Navicat 仍然报错 1251，请在 Navicat 连接设置中：');
    console.log('1. 点击"高级"标签');
    console.log('2. 在"其他"部分找到"允许加载本地 INFILE"选项');
    console.log('3. 或者尝试更新 Navicat 到最新版本');
    
    process.exit(0);
  } catch (error) {
    console.error('✗ 错误:', error.message);
    process.exit(1);
  }
}

fixAuth();
