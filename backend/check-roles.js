import db from './dist/database/connection.js';

async function checkRoles() {
  try {
    const userRoles = await db('user_roles').select('*');
    console.log('User Roles:', JSON.stringify(userRoles, null, 2));
    
    const roles = await db('roles').select('*');
    console.log('\nRoles:', JSON.stringify(roles, null, 2));
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

checkRoles();
