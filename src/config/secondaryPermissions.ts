/**
 * 系统二级权限配置
 * 定义所有一级页面下的二级页面/标签页
 */

export interface SecondaryPage {
  key: string;
  label: string;
  icon?: string;
  description?: string;
}

export interface PrimaryPage {
  key: string;
  label: string;
  path: string;
  secondaryPages: SecondaryPage[];
}

/**
 * 系统所有页面的二级权限配置
 */
export const SECONDARY_PERMISSIONS: PrimaryPage[] = [
  {
    key: 'data-maintenance',
    label: '数据维护',
    path: '/data-maintenance',
    secondaryPages: [
      { key: 'hospitals', label: '医院管理', icon: 'Building2', description: '管理医院基本信息' },
      { key: 'modules', label: '模块管理', icon: 'Layers', description: '管理业务模块定义' },
      { key: 'fields', label: '字段配置', icon: 'Database', description: '配置模块字段' },
      { key: 'status', label: '运营状态', icon: 'Activity', description: '管理运营状态选项' },
      { key: 'users', label: '人员权限', icon: 'Users', description: '管理用户和权限' },
      { key: 'roles', label: '角色设置', icon: 'Settings', description: '配置角色权限' },
      { key: 'regions', label: '区域省份', icon: 'MapPin', description: '管理区域和省份' },
    ],
  },
  {
    key: 'operation-dashboard',
    label: '运营看板',
    path: '/operation-dashboard',
    secondaryPages: [
      { key: 'overview', label: '总览', icon: 'LayoutDashboard', description: '运营数据总览' },
      { key: 'hospitals', label: '医院列表', icon: 'Building2', description: '医院运营数据' },
      { key: 'modules', label: '模块统计', icon: 'Layers', description: '模块使用统计' },
      { key: 'trends', label: '趋势分析', icon: 'TrendingUp', description: '数据趋势分析' },
    ],
  },
  {
    key: 'project-detail',
    label: '项目详情',
    path: '/projects/:id',
    secondaryPages: [
      { key: 'modules', label: '模块明细', icon: 'Layers', description: '查看模块详情' },
      { key: 'timeentry', label: '工时录入', icon: 'Timer', description: '录入工时' },
      { key: 'logs', label: '运营日志', icon: 'Clock', description: '查看运营日志' },
      { key: 'weekly', label: '周报', icon: 'FileText', description: '查看周报' },
      { key: 'bugs', label: 'Bug列表', icon: 'Bug', description: '查看Bug' },
    ],
  },
  // 可以继续添加其他页面的二级权限配置
];

/**
 * 默认权限配置（按角色）
 */
export const DEFAULT_SECONDARY_PERMISSIONS: Record<string, Record<string, string[]>> = {
  admin: {
    'data-maintenance': ['hospitals', 'modules', 'fields', 'status', 'users', 'roles', 'regions'],
    'operation-dashboard': ['overview', 'hospitals', 'modules', 'trends'],
    'project-detail': ['modules', 'timeentry', 'logs', 'weekly', 'bugs'],
  },
  manager: {
    'data-maintenance': ['hospitals'],
    'operation-dashboard': ['overview', 'hospitals', 'modules', 'trends'],
    'project-detail': ['modules', 'timeentry', 'logs', 'weekly', 'bugs'],
  },
  csm: {
    'data-maintenance': [],
    'operation-dashboard': ['overview', 'hospitals'],
    'project-detail': ['modules', 'logs', 'weekly', 'bugs'],
  },
  faq_reviewer: {
    'data-maintenance': [],
    'operation-dashboard': [],
    'project-detail': [],
  },
};

/**
 * 获取页面的二级权限配置
 */
export function getSecondaryPages(pageKey: string): SecondaryPage[] {
  const page = SECONDARY_PERMISSIONS.find(p => p.key === pageKey);
  return page?.secondaryPages || [];
}

/**
 * 获取角色的默认二级权限
 */
export function getDefaultPermissionsForRole(role: string, pageKey: string): string[] {
  return DEFAULT_SECONDARY_PERMISSIONS[role]?.[pageKey] || [];
}
