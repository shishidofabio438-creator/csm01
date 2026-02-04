import db from './src/database/connection.js';

async function checkUsers() {
  try {
    const users = await db('users').select('id', 'username', 'name', 'email');
    console.log('Users in database:');
    console.log(JSON.stringify(users, null, 2));
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkUsers();
