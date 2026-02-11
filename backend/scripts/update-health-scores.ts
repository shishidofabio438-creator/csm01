import { healthScoreService } from '../src/services/healthScoreService';
import { logger } from '../src/app';

async function updateHealthScores() {
  try {
    console.log('开始更新所有医院的健康分数...\n');

    const result = await healthScoreService.updateAllHospitalsHealth();

    console.log('\n更新完成！');
    console.log(`成功: ${result.updated} 个医院`);
    console.log(`失败: ${result.failed} 个医院\n`);

    console.log('详细结果:');
    result.results.forEach((r, index) => {
      console.log(`${index + 1}. 医院ID: ${r.hospitalId}, 健康等级: ${r.healthLevel}, 分数: ${r.score}`);
    });

    process.exit(0);
  } catch (error) {
    console.error('更新健康分数失败:', error);
    process.exit(1);
  }
}

updateHealthScores();
