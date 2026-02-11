/**
 * 健康度评分配置
 *
 * 健康度计算基于多个维度的加权评分：
 * 1. 模块运营状态 (40%)
 * 2. 使用量趋势 (30%)
 * 3. 问题/缺陷情况 (20%)
 * 4. 运营活跃度 (10%)
 *
 * 最终得分范围：0-100
 * - 80-100: green (健康)
 * - 50-79: yellow (关注)
 * - 0-49: red (风险)
 */

export interface HealthScoreConfig {
  weights: {
    moduleStatus: number;      // 模块运营状态权重
    usageTrend: number;         // 使用量趋势权重
    issueStatus: number;        // 问题状态权重
    operationActivity: number;  // 运营活跃度权重
  };
  thresholds: {
    green: number;   // 健康阈值
    yellow: number;  // 关注阈值
  };
  moduleStatusScores: {
    [key: string]: number;
  };
}

export const healthScoreConfig: HealthScoreConfig = {
  // 权重配置（总和为100）
  weights: {
    moduleStatus: 40,      // 模块运营状态占40%
    usageTrend: 30,        // 使用量趋势占30%
    issueStatus: 20,       // 问题状态占20%
    operationActivity: 10, // 运营活跃度占10%
  },

  // 健康度阈值
  thresholds: {
    green: 80,   // 80分以上为健康
    yellow: 50,  // 50-79分为关注
    // 50分以下为风险
  },

  // 模块状态评分（0-100）
  moduleStatusScores: {
    '运营中': 100,
    '试运营': 90,
    '运营调试': 80,
    '日常运营': 100,
    '期初排查': 60,
    '实施交付': 50,
    '已立项': 40,
    '暂停': 30,
    '挂起': 20,
    '运营回复-回复商务': 10,
    '运营回复-回复实施': 10,
  },
};

/**
 * 计算健康度等级
 */
export function calculateHealthLevel(score: number): 'green' | 'yellow' | 'red' {
  if (score >= healthScoreConfig.thresholds.green) {
    return 'green';
  } else if (score >= healthScoreConfig.thresholds.yellow) {
    return 'yellow';
  } else {
    return 'red';
  }
}

/**
 * 健康度说明
 */
export const healthLevelDescriptions = {
  green: {
    label: '健康',
    description: '医院运营状态良好，各项指标正常',
    color: '#10b981',
    recommendations: [
      '继续保持当前运营策略',
      '定期收集用户反馈',
      '探索新的功能需求',
    ],
  },
  yellow: {
    label: '关注',
    description: '医院运营存在一些问题，需要关注和改进',
    color: '#f59e0b',
    recommendations: [
      '分析使用量下降原因',
      '及时处理待解决问题',
      '加强与医院的沟通',
      '优化运营策略',
    ],
  },
  red: {
    label: '风险',
    description: '医院运营状态不佳，存在流失风险',
    color: '#ef4444',
    recommendations: [
      '立即安排客户回访',
      '紧急处理高优先级问题',
      '制定改进计划',
      '考虑提供额外支持',
    ],
  },
};
