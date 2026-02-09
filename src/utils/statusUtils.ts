// 状态相关的工具函数和配置
// 这些是业务逻辑，不是模拟数据

import type {
  AggregatedStatus,
  ProjectAcceptanceStatus,
  StatusColorConfig,
  AcceptanceStatusConfig,
} from '@/types/models';

// 模块接口 - 兼容 snake_case 和 camelCase
interface ModuleLike {
  status: string;
  acceptance_status?: string;
  acceptanceStatus?: string;
}

// 获取综合状态
export function getAggregatedStatus(modules: ModuleLike[]): AggregatedStatus {
  if (!modules || modules.length === 0) return '未运营';

  // 定义运营中的状态
  const operatingStatuses = ['运营中', '试运营', '运营调试', '日常运营'];

  // 统计各类状态的模块数量
  const operatingCount = modules.filter((m) =>
    operatingStatuses.includes(m.status)
  ).length;
  const rejectedCount = modules.filter(
    (m) =>
      m.status === '运营回复-回复商务' || m.status === '运营回复-回复实施'
  ).length;
  const pausedCount = modules.filter(
    (m) => m.status === '暂停' || m.status === '挂起'
  ).length;
  const scheduledCount = modules.filter(
    (m) =>
      m.status === '期初排查' ||
      m.status === '实施交付' ||
      m.status === '已立项'
  ).length;

  // 所有模块都在运营中
  if (operatingCount === modules.length) {
    return '运营中';
  }

  // 部分模块在运营中
  if (operatingCount > 0 && operatingCount < modules.length) {
    return '部分运营中';
  }

  // 有驳回/异常
  if (rejectedCount > 0) {
    return '驳回/异常';
  }

  // 有暂停
  if (pausedCount > 0) {
    return '运营暂停';
  }

  // 有排期
  if (scheduledCount > 0) {
    return '运营排期';
  }

  return '未运营';
}

// 状态颜色映射
export const statusColorMap: Record<AggregatedStatus, StatusColorConfig> = {
  运营中: { bg: 'bg-success/10', text: 'text-success', dot: 'bg-success' },
  部分运营中: {
    bg: 'bg-blue-500/10',
    text: 'text-blue-600',
    dot: 'bg-blue-500',
  },
  运营排期: { bg: 'bg-primary/10', text: 'text-primary', dot: 'bg-primary' },
  运营暂停: { bg: 'bg-warning/10', text: 'text-warning', dot: 'bg-warning' },
  '驳回/异常': {
    bg: 'bg-destructive/10',
    text: 'text-destructive',
    dot: 'bg-destructive',
  },
  未运营: {
    bg: 'bg-muted',
    text: 'text-muted-foreground',
    dot: 'bg-muted-foreground',
  },
};

// 计算项目验收状态（从模块验收状态聚合）
export function getProjectAcceptanceStatus(
  modules: ModuleLike[]
): ProjectAcceptanceStatus {
  if (!modules || modules.length === 0) return 'not_accepted';

  // 兼容两种命名风格
  const acceptedCount = modules.filter(
    (m) => (m.acceptance_status || m.acceptanceStatus) === 'accepted'
  ).length;

  if (acceptedCount === modules.length) return 'accepted';
  if (acceptedCount > 0) return 'partial';
  return 'not_accepted';
}

// 验收状态配置
export const acceptanceStatusConfig: Record<
  ProjectAcceptanceStatus,
  AcceptanceStatusConfig
> = {
  accepted: {
    label: '已验收',
    bg: 'bg-success/10',
    text: 'text-success',
    border: 'border-success/30',
  },
  partial: {
    label: '部分验收',
    bg: 'bg-warning/10',
    text: 'text-warning',
    border: 'border-warning/30',
  },
  not_accepted: {
    label: '未验收',
    bg: 'bg-muted',
    text: 'text-muted-foreground',
    border: 'border-border',
  },
};

// 漏斗数据计算
export function calculateFunnelData(modules: ModuleLike[]) {
  if (!modules || modules.length === 0) {
    return {
      运营中: 0,
      运营排期: 0,
      运营暂停: 0,
      '驳回/异常': 0,
      未运营: 0,
    };
  }
  return {
    运营中: modules.filter((m) =>
      ['运营中', '试运营', '运营调试'].includes(m.status)
    ).length,
    运营排期: modules.filter((m) =>
      ['期初排查', '实施交付'].includes(m.status)
    ).length,
    运营暂停: modules.filter((m) => ['暂停', '挂起'].includes(m.status)).length,
    '驳回/异常': modules.filter((m) =>
      ['运营回复-回复商务', '运营回复-回复实施'].includes(m.status)
    ).length,
    未运营: modules.filter((m) => m.status === '已立项').length,
  };
}

// 颜色选项配置
export const statusColorOptions = [
  {
    value: 'success',
    label: '绿色',
    class: 'bg-success/30 text-success border-success/60 font-medium',
  },
  {
    value: 'primary',
    label: '蓝色',
    class: 'bg-primary/30 text-primary border-primary/60 font-medium',
  },
  {
    value: 'warning',
    label: '黄色',
    class: 'bg-yellow-100 text-yellow-700 border-yellow-400 font-medium',
  },
  {
    value: 'destructive',
    label: '红色',
    class: 'bg-destructive/30 text-destructive border-destructive/60 font-medium',
  },
  {
    value: 'muted',
    label: '灰色',
    class: 'bg-gray-200 text-gray-700 border-gray-400 font-medium',
  },
  {
    value: 'purple',
    label: '紫色',
    class: 'bg-purple-100 text-purple-700 border-purple-400 font-medium',
  },
  {
    value: 'orange',
    label: '橙色',
    class: 'bg-orange-100 text-orange-700 border-orange-400 font-medium',
  },
];

// 角色标签配置
export const roleLabels: Record<
  string,
  { label: string; class: string }
> = {
  admin: {
    label: '管理员',
    class: 'bg-destructive/10 text-destructive border-destructive/30',
  },
  manager: {
    label: '区域负责人',
    class: 'bg-primary/10 text-primary border-primary/30',
  },
  csm: {
    label: 'CSM',
    class: 'bg-success/10 text-success border-success/30',
  },
  faq_reviewer: {
    label: 'FAQ审核员',
    class: 'bg-warning/10 text-warning border-warning/30',
  },
};
