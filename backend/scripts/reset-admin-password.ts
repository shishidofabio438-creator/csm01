import bcryptjs from 'bcryptjs';
import db from '../src/database/connection';

/**
 * 重置admin用户密码
 * 默认密码: admin123
 */

async function resetAdminPassword() {
  try {
    console.log('开始重置admin密码...\n');

    // 查找admin用户
    const admin = await db('users').where('username', 'admin').first();

    if (!admin) {
      console.error('❌ 未找到admin用户');
      process.exit(1);
    }

    console.log(`✓ 找到用户: ${admin.name} (${admin.username})`);

    // 生成新密码哈希
    const newPassword = 'admin123';
    const salt = await bcryptjs.genSalt(10);
    const passwordHash = await bcryptjs.hash(newPassword, salt);

    console.log(`\n新密码: ${newPassword}`);
    console.log(`密码哈希: ${passwordHash.substring(0, 30)}...`);

    // 更新密码
    await db('users')
      .where('id', admin.id)
      .update({
        password_hash: passwordHash,
        updated_at: new Date(),
      });

    console.log('\n✅ 密码重置成功！');
    console.log('\n登录信息:');
    console.log(`用户名: admin`);
    console.log(`密码: admin123`);
    console.log(`\n请访问: http://localhost:8080/login`);

  } catch (error) {
    console.error('❌ 错误:', error);
    process.exit(1);
  } finally {
    await db.destroy();
  }
}

resetAdminPassword();
