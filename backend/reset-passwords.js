import bcryptjs from 'bcryptjs';
import db from './dist/database/connection.js';

async function resetPasswords() {
  try {
    const password = 'password';
    const passwordHash = await bcryptjs.hash(password, 10);
    
    // 更新所有用户的密码
    await db('users').update({ password_hash: passwordHash });
    
    console.log('All passwords reset to "password"');
    
    // 验证
    const users = await db('users').select('username', 'password_hash');
    console.log('\nUpdated users:');
    for (const user of users) {
      const isValid = await bcryptjs.compare(password, user.password_hash);
      console.log(`${user.username}: password valid = ${isValid}`);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

resetPasswords();
