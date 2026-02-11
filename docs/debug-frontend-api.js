// 在浏览器控制台运行此脚本，检查API返回的数据

// 1. 获取当前的token
const token = localStorage.getItem('accessToken');
console.log('Token found:', token ? 'Yes' : 'No');

if (!token) {
  console.error('No token found! Please login first.');
} else {
  // 2. 调用API
  fetch('http://192.168.5.76:3004/api/v1/hospital-baseline/configs/grouped', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  })
  .then(response => {
    console.log('Response status:', response.status);
    return response.json();
  })
  .then(data => {
    console.log('=== API Response ===');
    console.log('Full response:', data);

    const configs = data.configs || {};
    console.log('\n=== Categories ===');
    Object.keys(configs).sort().forEach(category => {
      const fields = configs[category];
      const label = fields[0]?.categoryLabel || category;
      console.log(`${category} (${label}): ${fields.length} fields`);
    });

    console.log(`\nTotal categories: ${Object.keys(configs).length}`);
    console.log('Category keys:', Object.keys(configs));
  })
  .catch(error => {
    console.error('Error:', error);
  });
}

