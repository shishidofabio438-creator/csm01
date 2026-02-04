import db from './dist/database/connection.js';

async function checkUsers() {
  try {
    const users = await db('users').select('*');
    console.log('Users in database:', JSON.stringify(users, null, 2));
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

checkUsers();
