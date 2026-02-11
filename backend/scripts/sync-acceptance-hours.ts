import knex from 'knex';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 加载 knexfile 配置
const knexConfig = await import(path.join(__dirname, '../knexfile.js'));
const db = knex(knexConfig.default.development);

/**
 * 同步工时记录的验收状态
 * 将当前验收状态为"已验收"的模块的所有工时记录标记为验收后工时
 */
async function syncAcceptanceHours() {
  try {
    console.log('开始同步工时记录的验收状态...');

    // 1. 获取所有验收状态为"已验收"的模块
    const acceptedModules = await db('modules')
      .where('acceptance_status', 'accepted')
      .select('id', 'name');

    console.log(`找到 ${acceptedModules.length} 个已验收的模块`);

    if (acceptedModules.length === 0) {
      console.log('没有需要更新的模块');
      return;
    }

    // 2. 更新这些模块的工时记录
    const moduleIds = acceptedModules.map(m => m.id);

    const updateResult = await db('time_statistics')
      .whereIn('module_id', moduleIds)
      .where('is_post_acceptance', false)
      .update({ is_post_acceptance: true });

    console.log(`成功更新 ${updateResult} 条工时记录`);
    console.log('\n已更新的模块:');
    acceptedModules.forEach(m => {
      console.log(`  - ${m.name} (${m.id})`);
    });

    console.log('\n同步完成!');
  } catch (error) {
    console.error('同步失败:', error);
    throw error;
  } finally {
    await db.destroy();
  }
}

// 执行脚本
syncAcceptanceHours()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
