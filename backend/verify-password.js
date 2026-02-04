import bcryptjs from 'bcryptjs';

async function verifyPassword() {
  try {
    // 数据库中 admin 用户的密码哈希
    const passwordHash = '$2a$10$Ru5/rT00egtUk20wn2ieOehL6gAlCrTg5oYdgtKwQlIToASkBTRde';
    
    // 尝试验证 "password"
    const isValid = await bcryptjs.compare('password', passwordHash);
    console.log('Password "password" matches:', isValid);
    
    // 尝试其他常见密码
    const passwords = ['123456', 'admin123', 'test123', ''];
    for (const pwd of passwords) {
      const match = await bcryptjs.compare(pwd, passwordHash);
      console.log(`Password "${pwd}" matches:`, match);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

verifyPassword();
